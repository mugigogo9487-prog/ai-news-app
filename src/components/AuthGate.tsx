import { auth } from "@clerk/nextjs/server";
import { SignInPrompt } from "./SignInPrompt";

/** 로그인한 사용자에게만 children을 렌더링한다. auth()를 쓰므로 <Suspense> 안에 둔다. */
export async function AuthGate({ children }: { children: React.ReactNode }) {
  const { userId } = await auth();
  return userId ? children : <SignInPrompt />;
}
