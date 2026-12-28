import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { and, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { articles, categories } from "@/db/schema";
import { getCategories } from "@/lib/categories";
import { AddCategoryButton } from "@/components/AddCategoryButton";
import { AuthGate } from "@/components/AuthGate";
import { FetchNewsButton } from "@/components/FetchNewsButton";
import { Header } from "@/components/Header";
import { NewsCard } from "@/components/NewsCard";
import { Pagination } from "@/components/Pagination";

export const metadata: Metadata = { title: "대시보드 | AI 뉴스 수집기" };

// "뉴스 가져오기" 서버 액션은 외부 피드 응답을 기다린다(피드마다 최대 15초)
export const maxDuration = 60;

const UNCATEGORIZED = "none";
const PAGE_SIZE = 9;

function dashboardHref(category: string | undefined, page = 1) {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/dashboard?${query}` : "/dashboard";
}

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <Suspense fallback={<p className="text-sm text-zinc-500">불러오는 중…</p>}>
          <AuthGate>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <h1 className="text-2xl font-bold">AI 뉴스</h1>
              <FetchNewsButton />
            </div>
            <Suspense fallback={<p className="text-sm text-zinc-500">뉴스를 불러오는 중…</p>}>
              <NewsList searchParams={searchParams} />
            </Suspense>
          </AuthGate>
        </Suspense>
      </main>
    </>
  );
}

async function NewsList({ searchParams }: Pick<PageProps<"/dashboard">, "searchParams">) {
  const { userId } = await auth.protect();
  const { category, page: pageParam } = await searchParams;
  const cats = await getCategories(userId);

  const tabs = [
    { key: undefined, label: "전체", filter: undefined },
    ...cats.map((c) => ({ key: String(c.id), label: c.name, filter: eq(articles.categoryId, c.id) })),
    { key: UNCATEGORIZED, label: "미분류", filter: isNull(articles.categoryId) },
  ];
  // 없는 카테고리(삭제됨, 잘못된 주소)면 전체를 보여준다
  const selected = tabs.find((t) => t.key === category) ?? tabs[0];

  const where = and(eq(articles.userId, userId), isNotNull(articles.processedAt), selected.filter);
  const totalPages = Math.max(1, Math.ceil((await db.$count(articles, where)) / PAGE_SIZE));
  // 잘못된 값이면 첫 페이지, 범위를 넘으면 마지막 페이지를 보여준다
  const requested = typeof pageParam === "string" && /^\d+$/.test(pageParam) ? Number(pageParam) : 1;
  const page = Math.min(Math.max(requested, 1), totalPages);

  const rows = await db
    .select({ article: articles, categoryName: categories.name })
    .from(articles)
    .leftJoin(categories, eq(articles.categoryId, categories.id))
    .where(where)
    // 발행일이 없는 기사는 수집 시각을 기준으로 정렬한다
    .orderBy(desc(sql`coalesce(${articles.publishedAt}, ${articles.createdAt})`), desc(articles.id))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);

  return (
    <>
      <nav className="mb-6 flex flex-wrap gap-2" aria-label="카테고리 필터">
        {tabs.map((t) => (
          <Link
            key={t.key ?? "all"}
            href={dashboardHref(t.key)}
            aria-current={t === selected ? "page" : undefined}
            className={`rounded-full border px-3 py-1 text-sm transition ${
              t === selected
                ? "border-zinc-900 bg-zinc-900 text-white"
                : "border-zinc-300 bg-white text-zinc-700 hover:border-zinc-500"
            }`}
          >
            {t.label}
          </Link>
        ))}
        <AddCategoryButton />
      </nav>

      {rows.length === 0 ? (
        <p className="rounded-lg border border-dashed border-zinc-300 bg-white p-10 text-center text-zinc-500">
          {selected.key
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
      <Pagination page={page} totalPages={totalPages} hrefFor={(p) => dashboardHref(selected.key, p)} />
    </>
  );
}
