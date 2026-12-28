"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { articles } from "@/db/schema";
import { fetchFeedItems } from "@/lib/rss";

export type FetchNewsResult = {
  added: number;
  skipped: number;
  errors: string[];
};

/** 최근 24시간 기사를 피드에서 가져와 저장한다. 번역·요약·분류는 아직 하지 않는다. */
export async function fetchNews(): Promise<FetchNewsResult> {
  const { userId } = await auth();
  if (!userId) throw new Error("로그인이 필요합니다.");

  const { items, errors } = await fetchFeedItems();

  // 이미 저장된 기사는 사용자 + URL 고유 인덱스에 걸려 건너뛴다
  const inserted = items.length
    ? await db
        .insert(articles)
        .values(
          items.map((item) => ({
            userId,
            source: item.source,
            url: item.url,
            originalTitle: item.title,
            author: item.author,
            titleKo: item.title,
            summaryKo: item.summary,
            content: item.body || null,
            publishedAt: item.publishedAt,
          })),
        )
        .onConflictDoNothing({ target: [articles.userId, articles.url] })
        .returning({ id: articles.id })
    : [];

  revalidatePath("/");
  revalidatePath("/dashboard");
  return { added: inserted.length, skipped: items.length - inserted.length, errors };
}
