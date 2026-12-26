import { clerkMiddleware } from "@clerk/nextjs/server";

// 여기서는 로그인 정보만 읽는다. 접근 차단은 각 페이지(AuthGate, auth.protect)와
// 서버 액션에서 직접 한다. 새 페이지나 액션을 만들 때도 반드시 로그인 확인을 넣는다.
export default clerkMiddleware();

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
