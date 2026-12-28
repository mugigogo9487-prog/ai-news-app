# CLAUDE.md

이 파일은 Claude Code(claude.ai/code)가 이 저장소에서 작업할 때 참고하는 안내서다. 이 파일은 항상 한글로 작성한다.

@AGENTS.md

## 프로젝트 상태

AI 뉴스 수집기: 필요할 때 RSS로 영어 AI 뉴스를 가져오고, Claude가 한국어로 번역·요약·분류해 카드로 보여주며, 선택한 카드를 노션에 저장한다.

로그인, 뉴스 수집, 번역·요약·분류, 카테고리 관리, 노션 저장까지 구현되어 있다. 설치와 환경변수 설정은 `README.md`에 있다.

요구사항의 기준은 `PRD.md`지만 현재 구현과 다른 부분이 있다. 아래 [PRD와 다른 점](#prd와-다른-점)을 먼저 확인한다.

## 명령어

```bash
npm run dev        # 개발 서버 (http://localhost:3000)
npm run build      # 프로덕션 빌드, 타입 검사 포함
npm run lint       # ESLint. 파일 하나만 검사: npx eslint src/app/page.tsx
npx tsc --noEmit   # 타입 검사만
npm run db:push    # src/db/schema.ts를 .env.local의 DATABASE_URL이 가리키는 DB에 바로 반영
npm run db:studio  # Drizzle Studio
```

- 테스트 프레임워크는 아직 없다.
- 마이그레이션 파일은 만들지 않고 `db:push`만 사용한다. 스키마를 바꾸면 코드와 DB를 함께 맞춘다.

## 코드 구조

- `src/app/page.tsx`: 뉴스 목록과 카테고리 필터(`?category=<id>`, 미분류는 `none`)
- `src/app/dashboard/page.tsx`: 대시보드. 뉴스 카드 목록(9개씩 페이지 나눔, `?page=<번호>`), 카테고리 필터와 추가. 화면 기준은 `ui.md`
- `src/app/categories/page.tsx`: 카테고리 관리
- `src/app/actions/`: 서버 액션. `news.ts`(수집), `categories.ts`(추가·수정·삭제), `notion.ts`(노션 저장)
- `src/app/api/process-news/route.ts`: 대기 중인 기사를 한 묶음씩 번역·요약·분류
- `src/lib/`: 서버 전용 코드. `process-news.ts`(기사 선점과 처리), `rss.ts`(피드), `claude.ts`(번역·요약·분류), `categories.ts`(조회와 기본 카테고리 생성), `notion-mcp.ts`(노션 MCP)
- `src/db/`: Drizzle 스키마와 Neon HTTP 연결. 연결은 처음 사용할 때 만든다.
- `src/proxy.ts`: Clerk 미들웨어. 로그인 정보만 읽고 접근은 막지 않는다.

## Next.js 설정

- App Router를 사용하며 코드는 `src/app`에 둔다. `@/*`는 `src/*`를 가리킨다.
- 내장 문서는 `node_modules/next/dist/docs/`에 있고, App Router 문서는 그 아래 `01-app`이다.
- `next.config.ts`에 `cacheComponents`와 `partialPrefetching`이 켜져 있다. 캐시하지 않은 데이터(DB 호출, `fetch`)와 요청 데이터(`auth()`, `cookies()`, `headers()`, `params`, `searchParams`)는 `<Suspense>` 안에서 읽어야 하며, 그렇지 않으면 사전 렌더링에서 오류가 난다. 이 앱의 데이터는 대부분 사용자별 데이터이므로 `"use cache"`를 쓸 때는 사용자 간에 캐시가 섞이지 않게 주의한다.
- 요청을 가로채는 파일은 `proxy.ts`다. `middleware.ts`는 예전 이름이다.
- Tailwind CSS 4는 `next.config.ts`의 `@tailwindcss/turbopack` 로더로 동작한다. PostCSS 설정과 `tailwind.config` 파일은 없고, 테마 토큰은 `src/app/globals.css`에 있다.

## 지켜야 할 규칙

- **로그인과 소유권:** `proxy.ts`가 접근을 막지 않으므로 새 페이지와 서버 액션마다 직접 확인한다. 페이지는 `AuthGate`와 `auth.protect()`, 서버 액션과 Route Handler는 `auth()`를 사용한다. 뉴스와 카테고리를 조회하거나 변경할 때는 항상 `userId` 조건을 넣는다.
- **수집:** 버튼을 클릭할 때만 실행한다. 최근 24시간 안에 발행된 기사만 가져오고, 발행일을 알 수 없는 기사는 제외한다. 기사는 사용자 + URL 기준으로 한 번만 저장한다(URL은 `utm_*`와 `#`을 떼고 비교, 고유 인덱스로 중복을 막음). 한 피드가 실패해도 나머지는 계속 처리한다.
- **피드:** TechCrunch는 RSS, The Verge는 Atom이라 필드가 다르다(작성자는 각각 `creator`, `author`). 피드의 HTML은 그대로 렌더링하지 않고 텍스트만 추출한다. 기사 내용은 Claude에 지시가 아닌 데이터로 전달한다.
- **Claude 처리:** `fetchNews`는 새 기사를 대기 상태(`processedAt`이 `null`)로 저장만 하고, 버튼이 `/api/process-news`를 남은 기사가 없을 때까지 반복 호출하며 매번 `router.refresh()`로 목록을 갱신한다. 서버 액션을 연달아 호출하면 마지막 액션이 끝날 때까지 화면이 갱신되지 않으므로 Route Handler를 유지한다. 한 번에 5건을 처리해 60초 제한을 지킨다. 기사는 `claimedAt`으로 선점해 중복 호출을 막고, 5분이 지난 선점은 무효로 본다. 기사 문제로 3번 실패하면(`attempts`) 더 시도하지 않으며, API 오류는 횟수에 넣지 않는다. 화면과 노션 저장은 처리가 끝난 기사만 다룬다.
- **Claude 출력:** 구조화된 출력(structured outputs)으로 제목, 요약, 카테고리를 받는다. 카테고리는 사용자의 현재 카테고리와 '미분류'로 제한한다. 모델 기본값은 `claude-haiku-5-5`이고 `CLAUDE_MODEL` 환경변수로 바꾼다. Haiku는 서버 측 `fallbacks`를 지원하지 않으므로 넣지 않는다.
- **미분류:** DB에 저장된 카테고리가 아니라 `articles.categoryId`가 `null`인 상태다. 카테고리를 삭제하면 외래 키 설정(`on delete set null`)에 따라 해당 뉴스가 미분류가 된다.
- **노션:** 오픈소스 서버 `@notionhq/notion-mcp-server`를 자식 프로세스(stdio)로 실행하고 연결을 재사용한다. 서버리스 환경에서는 이 방식을 그대로 쓸 수 없다. 저장할 때는 대상 데이터베이스에 있는 속성만 채운다. `NOTION_TOKEN`은 서버에서만 사용하고 브라우저에 노출하지 않는다.
- **화면:** UI는 한국어로 제공하고 데스크톱과 모바일에서 모두 사용할 수 있어야 한다. 모든 카드에 출처와 원문 링크를 표시한다.

## PRD와 다른 점

현재 코드가 `PRD.md`와 다르거나 아직 구현하지 않은 부분이다. 관련 작업을 할 때는 어느 쪽에 맞출지 사용자에게 확인하고, 차이가 해소되면 이 목록에서 지운다.

- **노션 연결:** PRD는 호스팅 서버 `https://mcp.notion.com/mcp`와 사용자별 OAuth를 요구하지만, 현재는 `NOTION_TOKEN`과 `NOTION_DATABASE_ID`를 앱 전체가 공유한다. 따라서 어느 사용자가 저장해도 같은 노션 데이터베이스에 들어간다.
- **기본 카테고리:** 코드의 기본값은 모델/연구, 제품/서비스, 비즈니스/투자, 정책/규제, 기타다.
- **기사 이미지:** 수집하거나 표시하지 않는다.
- **작성자:** PRD에 없는 `author`를 수집해 저장하지만 카드에는 아직 표시하지 않는다.
