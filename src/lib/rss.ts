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

const ITEMS_PER_FEED = 10;
const MAX_BODY_CHARS = 6000;

export type FeedItem = {
  source: string;
  url: string;
  title: string;
  author: string | null;
  body: string;
  publishedAt: Date | null;
};

// 작성자: RSS(TechCrunch)는 creator, Atom(The Verge)은 author에 들어온다
type CustomItem = { "content:encoded"?: string; author?: string };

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

/** 각 피드에서 최신 기사 10개씩 가져온다. 한 피드가 실패해도 나머지는 계속 진행. */
export async function fetchFeedItems(): Promise<{ items: FeedItem[]; errors: string[] }> {
  const errors: string[] = [];
  const results = await Promise.allSettled(
    FEEDS.map(async (feed) => {
      const parsed = await parser.parseURL(feed.url);
      return parsed.items.slice(0, ITEMS_PER_FEED).flatMap((item): FeedItem[] => {
        const url = item.link?.trim();
        const title = item.title ? decodeEntities(item.title).trim() : undefined;
        if (!url || !title) return [];
        const author = item.creator || item.author;
        const raw = item["content:encoded"] || item.content || item.contentSnippet || item.summary || "";
        const date = item.isoDate ? new Date(item.isoDate) : null;
        return [
          {
            source: feed.source,
            url,
            title,
            author: author ? decodeEntities(author).trim() || null : null,
            body: stripHtml(raw).slice(0, MAX_BODY_CHARS),
            publishedAt: date && !isNaN(date.getTime()) ? date : null,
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
  return { items, errors };
}
