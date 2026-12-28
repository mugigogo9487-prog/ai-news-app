import "server-only";
import { and, desc, eq, isNull, lt, notInArray, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { articles } from "@/db/schema";
import { getCategories } from "./categories";
import { isClaudeApiError, processArticle } from "./claude";

const BATCH_SIZE = 5;
const MAX_ATTEMPTS = 3;

export type ProcessNewsResult = {
  done: number;
  failed: { id: number; error: string }[];
  remaining: number;
};

/** 지금 처리할 수 있는 기사. 다른 요청이 선점한 기사는 5분이 지나야 다시 대상이 된다. */
export function claimable(userId: string, excludeIds: number[] = []) {
  return and(
    eq(articles.userId, userId),
    isNull(articles.processedAt),
    lt(articles.attempts, MAX_ATTEMPTS),
    or(isNull(articles.claimedAt), lt(articles.claimedAt, sql`now() - interval '5 minutes'`)),
    excludeIds.length ? notInArray(articles.id, excludeIds) : undefined,
  );
}

/**
 * 대기 중인 기사를 최대 5건 번역·요약·분류한다. 화면에서 남은 기사가 없을 때까지 반복 호출한다.
 * excludeIds: 이번 실행에서 이미 실패해 다시 시도하지 않을 기사
 */
export async function processNews(userId: string, excludeIds: number[]): Promise<ProcessNewsResult> {
  const categories = await getCategories(userId);

  // 한 문장으로 고르고 선점해, 여러 탭에서 동시에 실행해도 같은 기사를 두 번 처리하지 않는다
  const next = db
    .select({ id: articles.id })
    .from(articles)
    .where(claimable(userId, excludeIds))
    .orderBy(desc(articles.publishedAt), desc(articles.id))
    .limit(BATCH_SIZE)
    .for("update", { skipLocked: true });
  const batch = await db
    .update(articles)
    .set({ claimedAt: sql`now()`, attempts: sql`${articles.attempts} + 1` })
    .where(sql`${articles.id} = any(array(${next}))`)
    .returning();

  const failed: ProcessNewsResult["failed"] = [];
  await Promise.all(
    batch.map(async (article) => {
      const own = and(eq(articles.id, article.id), eq(articles.userId, userId));
      try {
        const result = await processArticle(
          { source: article.source, title: article.originalTitle, body: article.content },
          categories,
        );
        await db
          .update(articles)
          .set({
            titleKo: result.titleKo,
            summaryKo: result.summaryKo,
            categoryId: categories.find((c) => c.name === result.categoryName)?.id ?? null,
            processedAt: sql`now()`,
            claimedAt: null,
          })
          .where(own);
      } catch (e) {
        console.error(`[processNews] 기사 ${article.id}`, e);
        const apiError = isClaudeApiError(e);
        failed.push({
          id: article.id,
          error: `${article.originalTitle}: ${apiError ? "Claude API 호출에 실패했습니다." : "번역·요약하지 못했습니다."}`,
        });
        // API 문제는 기사 탓이 아니므로 시도 횟수를 되돌린다
        await db
          .update(articles)
          .set({ claimedAt: null, ...(apiError && { attempts: article.attempts - 1 }) })
          .where(own)
          // 되돌리지 못해도 5분 뒤에는 선점이 풀린다
          .catch((err) => console.error(`[processNews] 기사 ${article.id} 선점 해제 실패`, err));
      }
    }),
  );

  const remaining = await db.$count(
    articles,
    claimable(userId, [...excludeIds, ...failed.map((f) => f.id)]),
  );
  return { done: batch.length - failed.length, failed, remaining };
}
