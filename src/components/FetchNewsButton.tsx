"use client";

import { useState, useTransition } from "react";
import { fetchNews, type FetchNewsResult } from "@/app/actions/news";

export function FetchNewsButton() {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<FetchNewsResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onClick = () => {
    setError(null);
    setResult(null);
    startTransition(async () => {
      try {
        setResult(await fetchNews());
      } catch (e) {
        setError(e instanceof Error ? e.message : "뉴스를 가져오지 못했습니다.");
      }
    });
  };

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        onClick={onClick}
        disabled={pending}
        className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60"
      >
        {pending ? "가져오는 중… (최대 1~2분)" : "뉴스 가져오기"}
      </button>
      {result && (
        <p className="text-sm text-zinc-600">
          새 뉴스 {result.added}개 추가 · 이미 있음 {result.skipped}개
          {result.failed > 0 && ` · 실패 ${result.failed}개`}
        </p>
      )}
      {result?.errors.length ? (
        <details className="max-w-md text-xs text-red-600">
          <summary className="cursor-pointer">오류 {result.errors.length}건 보기</summary>
          <ul className="mt-1 list-disc pl-4">
            {result.errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </details>
      ) : null}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
