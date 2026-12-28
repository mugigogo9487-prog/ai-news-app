"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { fetchNews } from "@/app/actions/news";
import type { ProcessNewsResult } from "@/lib/process-news";

type Progress = { finished: number; total: number };
type Result = { done: number; skipped: number; remaining: number; errors: string[] };

async function processBatch(excludeIds: number[]): Promise<ProcessNewsResult> {
  const res = await fetch("/api/process-news", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ excludeIds }),
  });
  if (!res.ok) throw new Error(`/api/process-news 응답 ${res.status}`);
  return res.json();
}

export function FetchNewsButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onClick = async () => {
    setPending(true);
    setError(null);
    setResult(null);
    setProgress(null);
    try {
      const { skipped, pending: waiting, errors: feedErrors } = await fetchNews();
      const errors = [...feedErrors];
      const failedIds: number[] = [];
      let done = 0;
      let remaining = waiting;

      while (remaining > 0) {
        const finished = done + failedIds.length;
        setProgress({ finished, total: finished + remaining });
        const batch = await processBatch(failedIds);
        router.refresh(); // 끝난 카드부터 보여준다
        done += batch.done;
        failedIds.push(...batch.failed.map((f) => f.id));
        errors.push(...batch.failed.map((f) => f.error));
        remaining = batch.remaining;
        // 한 건도 성공하지 못했으면 API 키나 크레딧 문제일 수 있으므로 멈춘다
        if (batch.done === 0) break;
      }
      setResult({ done, skipped, remaining, errors });
    } catch (e) {
      // 프로덕션에서는 서버 오류 메시지가 영어 일반 문구로 바뀌므로 그대로 보여주지 않는다
      console.error("[fetchNews]", e);
      router.refresh(); // 응답을 못 받았어도 저장된 기사는 보여준다
      setError("뉴스를 가져오는 중 문제가 생겼습니다. 다시 누르면 남은 기사부터 이어서 처리합니다.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        onClick={onClick}
        disabled={pending}
        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60"
      >
        {!pending
          ? "뉴스 가져오기"
          : progress
            ? `번역 중… ${progress.finished}/${progress.total}`
            : "가져오는 중…"}
      </button>
      {result && (
        <p role="status" className="text-sm text-zinc-600">
          {result.done === 0 && result.errors.length === 0
            ? "최근 24시간 동안 새로운 뉴스가 없습니다."
            : `새 뉴스 ${result.done}개 추가 · 이미 있음 ${result.skipped}개`}
          {result.remaining > 0 && ` · 처리 대기 ${result.remaining}개`}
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
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
