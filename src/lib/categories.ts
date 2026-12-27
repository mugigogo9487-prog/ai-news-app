import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { articles, categories } from "@/db/schema";

const DEFAULT_CATEGORIES = [
  { name: "모델/연구", description: "새 AI 모델 발표, 벤치마크, 논문, 연구 성과" },
  { name: "제품/서비스", description: "AI 기능이 들어간 제품·앱 출시와 업데이트" },
  { name: "비즈니스/투자", description: "투자 유치, 인수합병, 실적, 기업 전략, 인사" },
  { name: "정책/규제", description: "정부 정책, 법률, 소송, 저작권, 안전·윤리 이슈" },
  { name: "기타", description: "위 카테고리에 맞지 않는 기사" },
];

/** 사용자의 카테고리 목록. 처음 사용하는 사용자에게는 기본 카테고리를 만들어 준다. */
export async function getCategories(userId: string) {
  const rows = await db
    .select()
    .from(categories)
    .where(eq(categories.userId, userId))
    .orderBy(asc(categories.id));
  if (rows.length > 0) return rows;

  // 카테고리도 기사도 없으면 신규 사용자로 보고 기본값 생성
  const [anyArticle] = await db
    .select({ id: articles.id })
    .from(articles)
    .where(eq(articles.userId, userId))
    .limit(1);
  if (anyArticle) return rows;

  return db
    .insert(categories)
    .values(DEFAULT_CATEGORIES.map((c) => ({ ...c, userId })))
    .onConflictDoNothing()
    .returning();
}
