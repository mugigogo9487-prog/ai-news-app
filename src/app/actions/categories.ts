"use server";

import { auth } from "@clerk/nextjs/server";
import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { categories } from "@/db/schema";

export type ActionResult = { ok: true } | { ok: false; error: string };

async function requireUser() {
  const { userId } = await auth();
  if (!userId) throw new Error("로그인이 필요합니다.");
  return userId;
}

function readForm(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  if (!name) return { error: "카테고리 이름을 입력하세요." } as const;
  if (name.length > 30) return { error: "카테고리 이름은 30자 이하로 입력하세요." } as const;
  return { name, description: description.slice(0, 200) } as const;
}

async function nameTaken(userId: string, name: string, exceptId?: number) {
  const [row] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(
      and(
        eq(categories.userId, userId),
        eq(categories.name, name),
        exceptId ? ne(categories.id, exceptId) : undefined,
      ),
    )
    .limit(1);
  return Boolean(row);
}

function done(): ActionResult {
  revalidatePath("/");
  revalidatePath("/dashboard");
  revalidatePath("/categories");
  return { ok: true };
}

export async function createCategory(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const userId = await requireUser();
  const input = readForm(formData);
  if ("error" in input) return { ok: false, error: input.error! };
  if (await nameTaken(userId, input.name)) return { ok: false, error: "이미 있는 카테고리 이름입니다." };

  await db.insert(categories).values({ userId, ...input });
  return done();
}

export async function updateCategory(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const userId = await requireUser();
  const id = Number(formData.get("id"));
  const input = readForm(formData);
  if ("error" in input) return { ok: false, error: input.error! };
  if (await nameTaken(userId, input.name, id)) return { ok: false, error: "이미 있는 카테고리 이름입니다." };

  await db
    .update(categories)
    .set(input)
    .where(and(eq(categories.id, id), eq(categories.userId, userId)));
  return done();
}

export async function deleteCategory(formData: FormData): Promise<void> {
  const userId = await requireUser();
  const id = Number(formData.get("id"));
  // 이 카테고리의 기사는 categoryId가 null(미분류)이 된다 (FK on delete set null)
  await db.delete(categories).where(and(eq(categories.id, id), eq(categories.userId, userId)));
  done();
}
