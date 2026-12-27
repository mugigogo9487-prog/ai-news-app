"use client";

import { useState, useTransition } from "react";
import { saveToNotion } from "@/app/actions/notion";

type Props = {
  id: number;
  titleKo: string;
  summaryKo: string;
  originalTitle: string;
  url: string;
  source: string;
  categoryName: string | null;
  publishedAt: string | null;
  notionPageUrl: string | null;
};

export function NewsCard(props: Props) {
  const [notionUrl, setNotionUrl] = useState(props.notionPageUrl);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const onSave = () => {
    setError(null);
    startTransition(async () => {
      const res = await saveToNotion(props.id);
      if (res.ok) setNotionUrl(res.url);
      else setError(res.error);
    });
  };

  const date = props.publishedAt
    ? new Date(props.publishedAt).toLocaleDateString("ko-KR", { year: "numeric", month: "short", day: "numeric" })
    : null;

  return (
    <article className="flex flex-col rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-full bg-blue-50 px-2 py-0.5 font-medium text-blue-700">
          {props.categoryName ?? "미분류"}
        </span>
        <span className="text-zinc-500">{props.source}</span>
        {date && <span className="text-zinc-500">· {date}</span>}
      </div>

      <h2 className="mb-2 text-lg font-semibold leading-snug">{props.titleKo}</h2>
      <p className="mb-4 flex-1 text-sm leading-relaxed text-zinc-700">{props.summaryKo}</p>

      <a
        href={props.url}
        target="_blank"
        rel="noopener noreferrer"
        className="mb-4 line-clamp-2 text-xs text-zinc-500 underline-offset-2 hover:underline"
        title={props.originalTitle}
      >
        원문: {props.originalTitle}
      </a>

      {notionUrl ? (
        <a
          href={notionUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg border border-green-300 bg-green-50 px-3 py-2 text-center text-sm font-medium text-green-700"
        >
          Notion에 저장됨 ✓
        </a>
      ) : (
        <button
          onClick={onSave}
          disabled={pending}
          className="rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium hover:bg-zinc-100 disabled:opacity-60"
        >
          {pending ? "저장 중…" : "Notion 저장"}
        </button>
      )}
      {error && <p role="alert" className="mt-2 text-xs text-red-600">{error}</p>}
    </article>
  );
}
