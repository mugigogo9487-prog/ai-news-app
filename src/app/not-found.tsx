import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-bold">페이지를 찾을 수 없습니다</h1>
      <p className="text-sm text-zinc-600">주소가 잘못되었거나 삭제된 페이지입니다.</p>
      <Link href="/" className="text-sm text-blue-600 hover:underline">
        홈으로 돌아가기
      </Link>
    </main>
  );
}
