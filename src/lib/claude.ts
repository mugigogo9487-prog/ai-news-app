import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod/v4";
import type { FeedItem } from "./rss";

const client = new Anthropic();
const MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";

export type ProcessedArticle = {
  titleKo: string;
  summaryKo: string;
  categoryName: string | null;
};

const SYSTEM_PROMPT = `당신은 해외 AI 뉴스를 한국 독자에게 전달하는 편집자입니다.
주어진 영어 기사를 읽고 다음을 작성하세요.
- titleKo: 자연스러운 한국어 제목 (원문 의미를 유지, 과장 금지)
- summaryKo: 핵심 내용을 담은 한국어 요약 3~4문장. 회사명·제품명은 원문 표기를 유지해도 됩니다.
- categoryName: 주어진 카테고리 목록 중 기사에 가장 잘 맞는 하나. 설명이 있다면 참고하세요.`;

/** 기사 1건을 한국어로 번역/요약하고 카테고리를 고른다. */
export async function processArticle(
  item: FeedItem,
  categories: { name: string; description: string }[],
): Promise<ProcessedArticle> {
  const names = categories.map((c) => c.name);
  const schema = z.object({
    titleKo: z.string(),
    summaryKo: z.string(),
    // 카테고리가 하나도 없으면 자유 문자열(이후 null 처리)
    categoryName: names.length > 0 ? z.enum(names as [string, ...string[]]) : z.string(),
  });

  const categoryList =
    names.length > 0
      ? categories.map((c) => `- ${c.name}${c.description ? `: ${c.description}` : ""}`).join("\n")
      : "(카테고리 없음 — categoryName에는 빈 문자열을 넣으세요)";

  const response = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: betaZodOutputFormat(schema) },
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: `카테고리 목록:\n${categoryList}\n\n<article source="${item.source}">\n<title>${item.title}</title>\n<body>${item.body || "(본문 없음 — 제목만으로 판단)"}</body>\n</article>`,
      },
    ],
  });

  if (response.stop_reason === "refusal") {
    throw new Error("Claude가 이 기사 처리를 거절했습니다.");
  }
  if (response.stop_reason === "max_tokens") {
    throw new Error("응답이 max_tokens에 도달해 잘렸습니다.");
  }
  const out = response.parsed_output;
  if (!out) throw new Error("Claude 응답을 해석하지 못했습니다.");

  return {
    titleKo: out.titleKo.trim(),
    summaryKo: out.summaryKo.trim(),
    categoryName: names.includes(out.categoryName) ? out.categoryName : null,
  };
}
