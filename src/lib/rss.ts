import "server-only";
import Parser from "rss-parser";

export const FEEDS = [
  {
    source: "TechCrunch",
    url: "https://techcrunch.com/category/artificial-intelligence/feed/",
  },
  {
    source: "The Verge",
    url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml",
  },
] as const;

const WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_BODY_CHARS = 6000;
const MAX_SUMMARY_CHARS = 500;

export type FeedItem = {
  source: string;
  url: string;
  title: string;
  author: string | null;
  summary: string; // 피드가 제공하는 원문 요약
  body: string;
  publishedAt: Date;
};

// 작성자: RSS(TechCrunch)는 creator, Atom(The Verge)은 author에 들어온다
type CustomItem = { "content:encoded"?: string; author?: string; summary?: string };

const parser = new Parser<Record<string, never>, CustomItem>({
  timeout: 15000,
  headers: { "User-Agent": "ai-news-collector/1.0 (RSS reader)" },
  customFields: { item: ["content:encoded"] },
});

const NAMED_ENTITIES: Record<string, string> = {
  nbsp: " ", amp: "&", quot: '"', apos: "'", lt: "<", gt: ">",
  hellip: "…", mdash: "—", ndash: "–", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”",
};

function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return NAMED_ENTITIES[e.toLowerCase()] ?? m;
  });
}

function stripHtml(html: string): string {
  const text = html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ");
  return decodeEntities(text).replace(/\s+/g, " ").trim();
}

/** 같은 기사를 같은 URL로 비교하도록 추적용 파라미터와 #을 뗀다. 웹 주소가 아니면 null. */
function normalizeUrl(link: string | undefined): string | null {
  const url = link && URL.canParse(link.trim()) ? new URL(link.trim()) : null;
  if (!url || !/^https?:$/.test(url.protocol)) return null;
  url.hash = "";
  for (const key of [...url.searchParams.keys()]) {
    if (key.toLowerCase().startsWith("utm_")) url.searchParams.delete(key);
  }
  return url.toString();
}

/**
 * 각 피드에서 최근 24시간 안에 발행된 기사를 가져온다. 발행일을 알 수 없는 기사는 제외한다.
 * URL이 같은 기사는 하나만 남긴다. 한 피드가 실패해도 나머지는 계속 진행.
 */
export async function fetchFeedItems(): Promise<{ items: FeedItem[]; errors: string[] }> {
  const errors: string[] = [];
  const since = Date.now() - WINDOW_MS;
  const results = await Promise.allSettled(
    FEEDS.map(async (feed) => {
      const parsed = await parser.parseURL(feed.url);
      return parsed.items.flatMap((item): FeedItem[] => {
        const url = normalizeUrl(item.link);
        const title = item.title ? decodeEntities(item.title).trim() : undefined;
        const publishedAt = new Date(item.isoDate ?? NaN);
        // 발행일이 잘못됐으면 NaN이라 비교가 거짓이 되어 제외된다
        if (!url || !title || !(publishedAt.getTime() >= since)) return [];
        const author = item.creator || item.author;
        const raw = item["content:encoded"] || item.content || item.contentSnippet || item.summary || "";
        const body = stripHtml(raw).slice(0, MAX_BODY_CHARS);
        // The Verge(Atom)는 summary를 따로 주고, TechCrunch(RSS)는 소개문이 본문 자리에 온다
        const summary = item.summary ? stripHtml(item.summary) : body;
        return [
          {
            source: feed.source,
            url,
            title,
            author: author ? decodeEntities(author).trim() || null : null,
            summary: summary.replace(/\s*\[…\]$/, "…").slice(0, MAX_SUMMARY_CHARS),
            body,
            publishedAt,
          },
        ];
      });
    }),
  );

  const items: FeedItem[] = [];
  results.forEach((r, i) => {
    if (r.status === "fulfilled") items.push(...r.value);
    else errors.push(`${FEEDS[i].source}: ${r.reason instanceof Error ? r.reason.message : String(r.reason)}`);
  });
  return { items: [...new Map(items.map((i) => [i.url, i])).values()], errors };
}
