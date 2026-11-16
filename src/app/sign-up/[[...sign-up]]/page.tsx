import { Suspense } from "react";
import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-6">
      <h1 className="text-2xl font-bold">AI 뉴스 수집기</h1>
      <Suspense>
        <SignUp />
      </Suspense>
    </main>
  );
}
