"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { SignInButton, useAuth, useClerk } from "@clerk/nextjs";

/** 로그인하지 않은 사용자에게 보이는 화면. 들어오면 로그인 모달을 바로 연다. */
export function SignInPrompt() {
  const { isLoaded, isSignedIn } = useAuth();
  const { openSignIn } = useClerk();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoaded || isSignedIn) return;
    // 로그인·회원가입 후 보고 있던 페이지로 돌아온다
    openSignIn({ fallbackRedirectUrl: pathname, signUpFallbackRedirectUrl: pathname });
  }, [isLoaded, isSignedIn, openSignIn, pathname]);

  return (
    <div className="flex flex-col items-center gap-4 py-24 text-center">
      <h1 className="text-2xl font-bold">로그인이 필요합니다</h1>
      <p className="text-sm text-zinc-600">로그인하면 해외 AI 뉴스를 한국어로 모아 볼 수 있습니다.</p>
      <SignInButton mode="modal" fallbackRedirectUrl={pathname} signUpFallbackRedirectUrl={pathname}>
        <button className="rounded-lg bg-zinc-900 px-5 py-2 text-sm font-medium text-white hover:bg-zinc-700">
          로그인
        </button>
      </SignInButton>
    </div>
  );
}
