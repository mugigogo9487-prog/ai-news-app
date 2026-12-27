import Link from "next/link";
import { UserButton } from "@clerk/nextjs";

export function Header() {
  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="text-lg font-bold">
          AI 뉴스 수집기
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/" className="text-zinc-600 hover:text-zinc-900">
            뉴스
          </Link>
          <Link href="/dashboard" className="text-zinc-600 hover:text-zinc-900">
            대시보드
          </Link>
          <Link href="/categories" className="text-zinc-600 hover:text-zinc-900">
            카테고리 관리
          </Link>
          <UserButton />
        </nav>
      </div>
    </header>
  );
}
