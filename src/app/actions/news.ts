"use server";

import { auth } from "@clerk/nextjs/server";
import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { articles } from "@/db/schema";
import { getCategories } from "@/lib/categories";
import { processArticle } from "@/lib/claude";
import { fetchFeedItems, type FeedItem } from "@/lib/rss";

export type FetchNewsResult = {
  added: number;
  skipped: number;
  failed: number;
  errors: string[];
};

const CONCURRENCY = 4;

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>) {
  const results: PromiseSettledResult<R>[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      try {
        results[i] = { status: "fulfilled", value: await fn(items[i]) };
      } catch (reason) {
        results[i] = { status: "rejected", reason };
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

export async function fetchNews(): Promise<FetchNewsResult> {
  const { userId } = await auth();
  if (!userId) throw new Error("로그인이 필요합니다.");

  const { items, errors } = await fetchFeedItems();

  // 피드 안 중복 + 이미 저장된 기사 제외
  const unique = [...new Map(items.map((i) => [i.url, i])).values()];
  const existing = unique.length
    ? await db
        .select({ url: articles.url })
        .from(articles)
        .where(and(eq(articles.userId, userId), inArray(articles.url, unique.map((i) => i.url))))
    : [];
  const existingUrls = new Set(existing.map((e) => e.url));
  const fresh = unique.filter((i) => !existingUrls.has(i.url));

  const cats = await getCategories(userId);
  const catIdByName = new Map(cats.map((c) => [c.name, c.id]));
  const catInput = cats.map((c) => ({ name: c.name, description: c.description }));

  let added = 0;
  const results = await mapLimit(fresh, CONCURRENCY, async (item: FeedItem) => {
    const p = await processArticle(item, catInput);
    const inserted = await db
      .insert(articles)
      .values({
        userId,
        source: item.source,
        url: item.url,
        originalTitle: item.title,
        author: item.author,
        titleKo: p.titleKo,
        summaryKo: p.summaryKo,
        publishedAt: item.publishedAt,
        categoryId: p.categoryName ? (catIdByName.get(p.categoryName) ?? null) : null,
      })
      .onConflictDoNothing()
      .returning({ id: articles.id });
    added += inserted.length;
  });

  results.forEach((r, i) => {
    if (r.status === "rejected") {
      const msg = r.reason instanceof Error ? r.reason.message : String(r.reason);
      console.error(`[fetchNews] ${fresh[i].url}:`, r.reason);
      errors.push(`"${fresh[i].title.slice(0, 40)}…" 처리 실패: ${msg}`);
    }
  });

  revalidatePath("/");
  revalidatePath("/dashboard");
  return {
    added,
    skipped: unique.length - fresh.length,
    failed: results.filter((r) => r.status === "rejected").length,
    errors,
  };
}
