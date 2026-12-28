import { Suspense } from "react";
import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { and, desc, eq, isNotNull, isNull, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { articles, categories } from "@/db/schema";
import { getCategories } from "@/lib/categories";
import { AuthGate } from "@/components/AuthGate";
import { Header } from "@/components/Header";
import { FetchNewsButton } from "@/components/FetchNewsButton";
import { NewsCard } from "@/components/NewsCard";

// "뉴스 가져오기" 서버 액션은 외부 피드 응답을 기다린다(피드마다 최대 15초)
export const maxDuration = 60;

const UNCATEGORIZED = "none";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <Suspense fallback={<p className="text-zinc-500">불러오는 중…</p>}>
          <AuthGate>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <h1 className="text-2xl font-bold">AI 뉴스</h1>
              <FetchNewsButton />
            </div>
            <Suspense
              fallback={<p className="text-zinc-500">뉴스를 불러오는 중…</p>}
            >
              <NewsList searchParams={searchParams} />
            </Suspense>
          </AuthGate>
        </Suspense>
      </main>
    </>
  );
}

async function NewsList({
  searchParams,
}: Pick<PageProps<"/">, "searchParams">) {
  const { userId } = await auth.protect();
  const { category } = await searchParams;
  const selected = typeof category === "string" ? category : undefined;

  const cats = await getCategories(userId);

  let filter: SQL | undefined;
  if (selected === UNCATEGORIZED) filter = isNull(articles.categoryId);
  else if (selected && /^\d+$/.test(selected))
    filter = eq(articles.categoryId, Number(selected));

  const rows = await db
    .select({ article: articles, categoryName: categories.name })
    .from(articles)
    .leftJoin(categories, eq(articles.categoryId, categories.id))
    .where(and(eq(articles.userId, userId), isNotNull(articles.processedAt), filter))
    .orderBy(desc(articles.publishedAt), desc(articles.id))
    .limit(200);

  const tabs = [
    { key: undefined, label: "전체" },
    ...cats.map((c) => ({ key: String(c.id), label: c.name })),
    { key: UNCATEGORIZED, label: "미분류" },
  ];

  return (
    <>
      <nav className="mb-6 flex flex-wrap gap-2" aria-label="카테고리 필터">
        {tabs.map((t) => {
          const active = selected === t.key;
          return (
            <Link
              key={t.key ?? "all"}
              href={t.key ? `/?category=${t.key}` : "/"}
              className={`rounded-full border px-3 py-1 text-sm transition ${
                active
                  ? "border-zinc-900 bg-zinc-900 text-white"
                  : "border-zinc-300 bg-white text-zinc-700 hover:border-zinc-500"
              }`}
            >
              {t.label}
            </Link>
          );
        })}
      </nav>

      {rows.length === 0 ? (
        <p className="rounded-lg border border-dashed border-zinc-300 bg-white p-10 text-center text-zinc-500">
          {selected
            ? "이 카테고리에 해당하는 뉴스가 없습니다."
            : "아직 뉴스가 없습니다. '뉴스 가져오기'를 눌러 보세요."}
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map(({ article, categoryName }) => (
            <NewsCard
              key={article.id}
              id={article.id}
              titleKo={article.titleKo}
              summaryKo={article.summaryKo}
              originalTitle={article.originalTitle}
              url={article.url}
              source={article.source}
              categoryName={categoryName}
              publishedAt={article.publishedAt?.toISOString() ?? null}
              notionPageUrl={article.notionPageUrl}
            />
          ))}
        </div>
      )}
    </>
  );
}
