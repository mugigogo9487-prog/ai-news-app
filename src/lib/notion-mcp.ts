import "server-only";
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

/**
 * 공식 Notion MCP 서버(@notionhq/notion-mcp-server)를 자식 프로세스(stdio)로 띄우고
 * MCP 클라이언트로 도구를 호출한다. 연결은 프로세스 안에서 재사용한다.
 */

type NotionSchema = { titleProp: string; props: Record<string, string> }; // 속성 이름 → 타입

const g = globalThis as unknown as {
  __notionMcp?: Promise<{ client: Client; tools: string[] }>;
  __notionSchema?: Promise<NotionSchema>;
};

function connect() {
  const token = process.env.NOTION_TOKEN;
  if (!token) throw new Error("NOTION_TOKEN 환경변수가 설정되지 않았습니다.");

  const cli = path.join(process.cwd(), "node_modules/@notionhq/notion-mcp-server/bin/cli.mjs");
  const transport = new StdioClientTransport({
    command: process.execPath, // 현재 Node 실행 파일
    args: [cli],
    env: { NOTION_TOKEN: token, PATH: process.env.PATH ?? "" },
    stderr: "inherit",
  });
  const client = new Client({ name: "ai-news-collector", version: "1.0.0" });

  const ready = (async () => {
    await client.connect(transport);
    const { tools } = await client.listTools();
    return { client, tools: tools.map((t) => t.name) };
  })();

  // 연결이 끊기거나 실패하면 다음 호출 때 다시 연결
  transport.onclose = () => {
    g.__notionMcp = undefined;
  };
  ready.catch(() => {
    g.__notionMcp = undefined;
  });
  return ready;
}

async function callTool(operation: string, args: Record<string, unknown>) {
  g.__notionMcp ??= connect();
  const { client, tools } = await g.__notionMcp;
  // 도구 이름은 operationId 기반 (버전에 따라 "API-" 접두사가 붙을 수 있음)
  const name = tools.find((t) => t === operation || t.endsWith(`-${operation}`));
  if (!name) throw new Error(`Notion MCP 도구 "${operation}"를 찾을 수 없습니다.`);

  const result = await client.callTool({ name, arguments: args });
  const content = result.content as { type: string; text?: string }[];
  const text = content.find((c) => c.type === "text")?.text ?? "{}";
  const data = JSON.parse(text);
  if (result.isError || data?.status === "error" || data?.object === "error") {
    throw new Error(`Notion 오류: ${data?.message ?? text}`);
  }
  return data;
}

/** NOTION_DATABASE_ID에서 ID를 읽는다. 데이터베이스 URL을 그대로 넣어도 된다. */
function getDatabaseId(): string {
  const value = process.env.NOTION_DATABASE_ID?.trim();
  if (!value) throw new Error("NOTION_DATABASE_ID 환경변수가 설정되지 않았습니다.");
  // URL의 ?v= 뒤는 보기(view) ID이므로 떼고, 경로 끝의 32자리 ID만 쓴다
  const id = value.split(/[?#]/)[0].replaceAll("-", "").match(/[0-9a-f]{32}(?=\/?$)/i)?.[0];
  if (!id) throw new Error("NOTION_DATABASE_ID에서 데이터베이스 ID를 찾을 수 없습니다. 데이터베이스 URL이나 32자리 ID를 넣어 주세요.");
  return id;
}

/** 대상 데이터베이스의 속성 구조를 읽어 둔다 (제목 속성 이름 등). */
function loadSchema(): Promise<NotionSchema> {
  const databaseId = getDatabaseId();

  return (async () => {
    const db = await callTool("retrieve-a-database", { database_id: databaseId });
    let properties: Record<string, { type: string }> | undefined = db.properties;
    if (!properties && db.data_sources?.[0]?.id) {
      const ds = await callTool("retrieve-a-data-source", { data_source_id: db.data_sources[0].id });
      properties = ds.properties;
    }
    if (!properties) throw new Error("Notion 데이터베이스 속성을 읽지 못했습니다.");

    const props = Object.fromEntries(Object.entries(properties).map(([k, v]) => [k, v.type]));
    const titleProp = Object.keys(props).find((k) => props[k] === "title");
    if (!titleProp) throw new Error("Notion 데이터베이스에 제목 속성이 없습니다.");
    return { titleProp, props };
  })();
}

async function getSchema() {
  g.__notionSchema ??= loadSchema();
  try {
    return await g.__notionSchema;
  } catch (e) {
    g.__notionSchema = undefined;
    throw e;
  }
}

const CATEGORY_NAMES = ["카테고리", "category", "분류"];
const SOURCE_NAMES = ["출처", "source", "매체"];
const SUMMARY_NAMES = ["요약", "summary", "텍스트"];

function findProp(props: Record<string, string>, type: string, names?: string[]) {
  const keys = Object.keys(props).filter((k) => props[k] === type);
  if (!names) return keys[0];
  return keys.find((k) => names.includes(k.toLowerCase()));
}

export type NotionArticle = {
  titleKo: string;
  summaryKo: string;
  originalTitle: string;
  url: string;
  source: string;
  category: string | null;
  publishedAt: Date | null;
};

/** 기사를 Notion 데이터베이스에 페이지로 저장하고 페이지 URL을 반환한다. */
export async function saveArticleToNotion(a: NotionArticle): Promise<string> {
  const { titleProp, props } = await getSchema();

  // 데이터베이스에 존재하는 속성만 채운다
  const properties: Record<string, unknown> = {
    [titleProp]: { title: [{ text: { content: a.titleKo.slice(0, 2000) } }] },
  };
  const categoryProp = findProp(props, "select", CATEGORY_NAMES);
  if (categoryProp && a.category) properties[categoryProp] = { select: { name: a.category } };
  const sourceProp = findProp(props, "select", SOURCE_NAMES);
  if (sourceProp) properties[sourceProp] = { select: { name: a.source } };
  const summaryProp = findProp(props, "rich_text", SUMMARY_NAMES);
  if (summaryProp) properties[summaryProp] = { rich_text: [{ text: { content: a.summaryKo.slice(0, 2000) } }] };
  const urlProp = findProp(props, "url");
  if (urlProp) properties[urlProp] = { url: a.url };
  const dateProp = findProp(props, "date");
  if (dateProp && a.publishedAt) properties[dateProp] = { date: { start: a.publishedAt.toISOString() } };

  const page = await callTool("post-page", {
    parent: { database_id: getDatabaseId() },
    properties,
    children: [
      {
        object: "block",
        type: "paragraph",
        paragraph: { rich_text: [{ type: "text", text: { content: a.summaryKo.slice(0, 2000) } }] },
      },
      {
        object: "block",
        type: "paragraph",
        paragraph: {
          rich_text: [
            { type: "text", text: { content: "원문: " } },
            { type: "text", text: { content: a.originalTitle.slice(0, 1900), link: { url: a.url } } },
          ],
        },
      },
    ],
  });

  return page.url as string;
}
