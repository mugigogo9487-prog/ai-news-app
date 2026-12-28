"use server";

import { auth } from "@clerk/nextjs/server";
import { and, eq, isNotNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { articles, categories } from "@/db/schema";
import { saveArticleToNotion } from "@/lib/notion-mcp";

export type SaveToNotionResult = { ok: true; url: string } | { ok: false; error: string };

export async function saveToNotion(articleId: number): Promise<SaveToNotionResult> {
  const { userId } = await auth();
  if (!userId) return { ok: false, error: "로그인이 필요합니다." };

  const [row] = await db
    .select({ article: articles, categoryName: categories.name })
    .from(articles)
    .leftJoin(categories, eq(articles.categoryId, categories.id))
    .where(and(eq(articles.id, articleId), eq(articles.userId, userId), isNotNull(articles.processedAt)))
    .limit(1);
  if (!row) return { ok: false, error: "기사를 찾을 수 없습니다." };
  if (row.article.notionPageUrl) return { ok: true, url: row.article.notionPageUrl };

  try {
    const url = await saveArticleToNotion({ ...row.article, category: row.categoryName });
    await db.update(articles).set({ notionPageUrl: url }).where(eq(articles.id, articleId));
    revalidatePath("/");
    revalidatePath("/dashboard");
    return { ok: true, url };
  } catch (e) {
    console.error("[saveToNotion]", e);
    return { ok: false, error: e instanceof Error ? e.message : "Notion 저장에 실패했습니다." };
  }
}
