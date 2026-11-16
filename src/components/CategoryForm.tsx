"use client";

import { useActionState, useEffect, useRef } from "react";
import { createCategory, updateCategory, type ActionResult } from "@/app/actions/categories";

type Props =
  | { mode: "create" }
  | { mode: "edit"; category: { id: number; name: string; description: string } };

export function CategoryForm(props: Props) {
  const action = props.mode === "create" ? createCategory : updateCategory;
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(action, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (props.mode === "create" && state?.ok) formRef.current?.reset();
  }, [state, props.mode]);

  const c = props.mode === "edit" ? props.category : undefined;

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-2 sm:flex-row sm:items-start">
      {c && <input type="hidden" name="id" value={c.id} />}
      <input
        name="name"
        defaultValue={c?.name}
        placeholder="이름 (예: 로보틱스)"
        maxLength={30}
        required
        className="rounded-lg border border-zinc-300 px-3 py-2 text-sm sm:w-40"
      />
      <input
        name="description"
        defaultValue={c?.description}
        placeholder="분류 기준 설명 (선택)"
        maxLength={200}
        className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm"
      />
      <button
        disabled={pending}
        className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-60"
      >
        {pending ? "저장 중…" : props.mode === "create" ? "추가" : "수정"}
      </button>
      {state && !state.ok && <p className="text-sm text-red-600 sm:basis-full">{state.error}</p>}
      {state?.ok && props.mode === "edit" && <p className="text-sm text-green-600">저장됨</p>}
    </form>
  );
}
