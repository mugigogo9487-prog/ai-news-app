"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { createCategory } from "@/app/actions/categories";

const inputClass = "mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm";

/** 카테고리 목록 끝에 두는 추가 버튼과 대화상자 */
export function AddCategoryButton() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // <form action>은 실패해도 입력값을 비우므로 onSubmit으로 처리한다
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    setError(null);
    startTransition(async () => {
      try {
        const res = await createCategory(null, formData);
        if (res.ok) {
          form.reset();
          dialogRef.current?.close();
        } else {
          setError(res.error);
        }
      } catch (err) {
        console.error("[createCategory]", err);
        setError("카테고리를 추가하지 못했습니다. 로그인 상태를 확인하고 다시 시도해 주세요.");
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="rounded-full border border-dashed border-zinc-400 px-3 py-1 text-sm text-zinc-600 transition hover:border-zinc-600 hover:text-zinc-900"
      >
        + 카테고리 추가
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="add-category-title"
        onClose={() => setError(null)}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl bg-white p-5 text-zinc-900 backdrop:bg-black/40"
      >
        <h2 id="add-category-title" className="mb-1 text-lg font-semibold">
          카테고리 추가
        </h2>
        <p className="mb-4 text-sm text-zinc-600">이후에 가져오는 뉴스부터 적용됩니다.</p>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <label className="text-sm font-medium">
            이름
            <input name="name" required maxLength={30} placeholder="예: 로보틱스" className={inputClass} />
          </label>
          <label className="text-sm font-medium">
            분류 기준 설명 (선택)
            <input
              name="description"
              maxLength={200}
              placeholder="예: 로봇, 자율주행 관련 소식"
              className={inputClass}
            />
          </label>
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium hover:bg-zinc-100"
            >
              취소
            </button>
            <button
              disabled={pending}
              className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-60"
            >
              {pending ? "추가 중…" : "추가"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
