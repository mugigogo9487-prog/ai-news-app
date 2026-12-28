import Link from "next/link";

type Props = {
  page: number;
  totalPages: number;
  hrefFor: (page: number) => string;
};

const SIBLINGS = 2; // 현재 페이지 앞뒤로 보여줄 번호 수

const BASE = "rounded-lg border px-3 py-2 text-sm font-medium transition";
const IDLE = `${BASE} border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100`;
const CURRENT = `${BASE} border-zinc-900 bg-zinc-900 text-white`;
const DISABLED = `${BASE} cursor-not-allowed border-zinc-300 bg-white text-zinc-700 opacity-60`;

/** 첫 페이지, 마지막 페이지, 현재 페이지와 그 앞뒤 2페이지를 보여준다. */
export function Pagination({ page, totalPages, hrefFor }: Props) {
  if (totalPages <= 1) return null;

  const around = Array.from({ length: SIBLINGS * 2 + 1 }, (_, i) => page - SIBLINGS + i);
  const pages = [...new Set([1, ...around, totalPages])].filter((p) => p >= 1 && p <= totalPages);

  const move = (label: string, target: number, disabled: boolean) =>
    disabled ? (
      <span role="link" aria-disabled="true" className={DISABLED}>
        {label}
      </span>
    ) : (
      <Link href={hrefFor(target)} className={IDLE}>
        {label}
      </Link>
    );

  const isFirst = page === 1;
  const isLast = page === totalPages;

  return (
    <nav className="mt-6 flex flex-wrap items-center justify-center gap-2" aria-label="페이지 이동">
      {move("처음", 1, isFirst)}
      {move("이전", page - 1, isFirst)}
      {pages.map((p, i) => (
        <span key={p} className="flex items-center gap-2">
          {i > 0 && p - pages[i - 1] > 1 && (
            <span aria-hidden="true" className="text-sm text-zinc-500">
              ...
            </span>
          )}
          <Link
            href={hrefFor(p)}
            aria-label={`${p}페이지`}
            aria-current={p === page ? "page" : undefined}
            className={p === page ? CURRENT : IDLE}
          >
            {p}
          </Link>
        </span>
      ))}
      {move("다음", page + 1, isLast)}
      {move("끝", totalPages, isLast)}
    </nav>
  );
}
