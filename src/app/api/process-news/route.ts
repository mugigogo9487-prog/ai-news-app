import { auth } from "@clerk/nextjs/server";
import { processNews } from "@/lib/process-news";

// Claude 응답을 최대 약 50초 기다린다
export const maxDuration = 60;

/**
 * 대기 중인 기사를 한 묶음 처리한다. 서버 액션을 연달아 호출하면 마지막 액션이 끝날 때까지
 * 화면 갱신이 미뤄지므로, 끝난 카드부터 보여주려고 Route Handler로 둔다.
 */
export async function POST(request: Request) {
  const { userId } = await auth();
  if (!userId) return Response.json({ error: "로그인이 필요합니다." }, { status: 401 });

  const body = await request.json().catch(() => null);
  const excludeIds: unknown = body?.excludeIds;
  if (!Array.isArray(excludeIds) || !excludeIds.every(Number.isSafeInteger)) {
    return Response.json({ error: "잘못된 요청입니다." }, { status: 400 });
  }
  return Response.json(await processNews(userId, excludeIds));
}
