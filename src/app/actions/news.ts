"use server";

import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { articles } from "@/db/schema";
import { claimable } from "@/lib/process-news";
import { fetchFeedItems } from "@/lib/rss";

export type FetchNewsResult = {
  added: number;
  skipped: number;
  pending: number; // Claude 처리를 기다리는 기사 수(이전에 실패한 기사 포함)
  errors: string[];
};

/** 최근 24시간 기사를 피드에서 가져와 처리 대기 상태로 저장한다. 번역·요약·분류는 /api/process-news가 한다. */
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

  const pending = await db.$count(articles, claimable(userId));
  return { added: inserted.length, skipped: items.length - inserted.length, pending, errors };
}
