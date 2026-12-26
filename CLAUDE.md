# CLAUDE.md

이 파일은 Claude Code(claude.ai/code)가 이 저장소에서 작업할 때 참고하는 안내서다. 이 파일은 항상 한글로 작성한다.

@AGENTS.md

## 프로젝트 상태

AI 뉴스 수집기: 필요할 때 RSS로 영어 AI 뉴스를 가져오고, Claude가 한국어로 번역·요약·분류해 카드로 보여주며, 선택한 카드를 노션에 저장한다.

요구사항의 기준은 `PRD.md`다. **[가정]** 표시는 임시로 정한 내용이며, 관련 미결정 사항은 PRD 10장에 있다.

현재는 `create-next-app`으로 만든 기본 뼈대만 있다. Clerk, Neon/Drizzle, Claude API, 노션 MCP는 PRD에 계획되어 있지만 아직 설치하지 않았다. 추가할 때마다 이 파일도 갱신한다.

## 명령어

```bash
npm run dev      # 개발 서버 (http://localhost:3000)
npm run build    # 프로덕션 빌드, 타입 검사 포함
npm run lint     # ESLint. 파일 하나만 검사: npx eslint src/app/page.tsx
```

테스트 프레임워크는 아직 없다.

## Next.js 설정

- App Router를 사용하며 코드는 `src/app`에 둔다. `@/*`는 `src/*`를 가리킨다.
- 내장 문서는 색인 파일 `node_modules/next/dist/docs/llms.txt`에서 찾는다. `messages/` 아래에는 빌드·런타임 오류별 설명이 있다.
- `next.config.ts`에 `cacheComponents`와 `partialPrefetching`이 켜져 있다. 캐시하지 않은 데이터(DB 호출, `fetch`)와 요청 데이터(`cookies()`, `headers()`, `params`, `searchParams`)는 `<Suspense>` 안에서 읽어야 하며, 그렇지 않으면 사전 렌더링에서 오류가 난다. 공유해도 되는 데이터라면 `"use cache"`로 캐시할 수도 있다. 이 앱의 데이터는 대부분 사용자별 데이터이므로 사용자 간에 캐시가 섞이지 않게 주의한다.
- 요청을 가로채는 파일은 `proxy.ts`다. `middleware.ts`는 예전 이름이다.
- Tailwind CSS 4는 `next.config.ts`의 `@tailwindcss/turbopack` 로더로 동작한다. PostCSS 설정과 `tailwind.config` 파일은 없고, 테마 토큰은 `src/app/globals.css`에 있다.

## PRD의 설계 제약

여러 기능에 걸쳐 적용되는 내용이다.

- **사용자별 분리:** 뉴스, 카테고리, 노션 연결은 모두 사용자에게 속한다. 로그인 여부와 소유권을 화면뿐 아니라 서버 코드에서도 확인한다.
- **수집:** 버튼을 클릭할 때만 실행한다. 기사는 사용자 + 출처 + 기사 고유 ID 기준으로 한 번만 저장한다. 이미 저장된 기사는 Claude를 호출하기 전에 건너뛰고, 수집이 동시에 중복 실행되지 않게 한다. 한 피드가 실패해도 다른 피드는 계속 처리한다. 번역에 실패한 기사는 완료로 저장하지 않아 다음 수집 때 다시 처리되게 한다.
- **요청 시간 제한:** 첫 수집은 약 30건이므로 배포 환경의 제한 시간 안에 끝내거나 나누어 처리한다.
- **피드:** TechCrunch는 RSS, The Verge는 Atom이므로 둘 다 지원한다. 피드의 HTML은 그대로 렌더링하지 않고, 기사 내용은 Claude에 지시가 아닌 데이터로 전달한다.
- **Claude 출력:** 구조화된 출력(structured outputs)으로 제목, 요약, 카테고리를 받는다. 카테고리는 사용자의 현재 카테고리 중 하나 또는 '미분류'여야 한다.
- **미분류:** 사용자가 수정하거나 삭제할 수 없는 시스템 항목이다. 카테고리를 삭제하면 해당 뉴스는 '미분류'로 옮기고, 이름을 바꾸면 기존 뉴스에도 반영한다.
- **노션:** 공식 호스팅 서버 `https://mcp.notion.com/mcp`를 사용자별 OAuth(PKCE)로 연결하고 토큰 갱신을 처리한다. 오픈소스 서버는 사용하지 않는다. 토큰은 암호화해 저장하고 브라우저에 노출하지 않는다.
- **화면:** UI는 한국어로 제공하고 데스크톱과 모바일에서 모두 사용할 수 있어야 한다. 모든 카드에 출처와 원문 링크를 표시한다.
