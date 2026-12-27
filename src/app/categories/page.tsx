import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { AuthGate } from "@/components/AuthGate";
import { Header } from "@/components/Header";
import { CategoryForm } from "@/components/CategoryForm";
import { deleteCategory } from "@/app/actions/categories";
import { getCategories } from "@/lib/categories";

export default function CategoriesPage() {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
        <Suspense
          fallback={<p className="text-sm text-zinc-500">불러오는 중…</p>}
        >
          <AuthGate>
            <h1 className="mb-2 text-2xl font-bold">카테고리 관리</h1>
            <p className="mb-6 text-sm text-zinc-600">
              새로 가져오는 뉴스는 아래 카테고리 중 하나로 자동 분류됩니다. 설명을
              적어 두면 분류가 더 정확해집니다. 카테고리를 삭제하면 해당 뉴스는
              &lsquo;미분류&rsquo;가 됩니다.
            </p>

            <section className="mb-8 rounded-xl border border-zinc-200 bg-white p-5">
              <h2 className="mb-3 font-semibold">새 카테고리</h2>
              <CategoryForm mode="create" />
            </section>

            <Suspense
              fallback={<p className="text-sm text-zinc-500">불러오는 중…</p>}
            >
              <CategoryList />
            </Suspense>
          </AuthGate>
        </Suspense>
      </main>
    </>
  );
}

async function CategoryList() {
  const { userId } = await auth.protect();
  const cats = await getCategories(userId);

  return (
    <ul className="space-y-3">
      {cats.map((c) => (
        <li
          key={c.id}
          className="rounded-xl border border-zinc-200 bg-white p-5"
        >
          <CategoryForm
            mode="edit"
            category={{ id: c.id, name: c.name, description: c.description }}
          />
          <form action={deleteCategory} className="mt-2 text-right">
            <input type="hidden" name="id" value={c.id} />
            <button className="text-sm text-red-600 hover:underline">
              삭제
            </button>
          </form>
        </li>
      ))}
      {cats.length === 0 && (
        <li className="text-sm text-zinc-500">카테고리가 없습니다.</li>
      )}
    </ul>
  );
}
