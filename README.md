# AI 뉴스 수집기

해외 AI 뉴스를 한국어로 모아 보는 웹 앱입니다. 버튼을 누르면 TechCrunch와 The Verge의 최신 AI 기사를 가져오고, Claude가 번역·요약·분류해 카드로 보여줍니다. 마음에 드는 기사는 노션 데이터베이스에 저장할 수 있습니다.

## 주요 기능

- **뉴스 수집:** 최근 24시간 안에 발행된 기사를 RSS로 가져옵니다. 이미 가져온 기사는 건너뜁니다.
- **번역·요약·분류:** Claude가 한국어 제목과 요약을 쓰고 카테고리를 고릅니다. 처리가 끝난 기사부터 화면에 나타납니다.
- **카테고리 관리:** 기본 카테고리 5개로 시작하며 직접 추가·수정·삭제할 수 있습니다. 변경한 내용은 이후에 가져오는 뉴스부터 적용됩니다.
- **노션 저장:** 카드의 `뉴스 저장`을 누르면 노션에 저장되고 버튼이 `저장됨`으로 바뀝니다. `저장됨`을 누르면 노션 페이지가 열립니다.
- **사용자별 목록:** 뉴스와 카테고리는 로그인한 사용자마다 따로 관리됩니다.

## 기술 스택

| 역할 | 사용 기술 |
|---|---|
| 웹 프레임워크 | Next.js 16 (App Router), React 19, TypeScript |
| 스타일 | Tailwind CSS 4 |
| 로그인 | Clerk |
| 데이터베이스 | Neon Postgres, Drizzle ORM |
| 번역·요약·분류 | Claude API (기본 모델 `claude-haiku-5-5`) |
| 노션 저장 | Notion MCP 서버 (`@notionhq/notion-mcp-server`) |

## 시작하기

Node.js 20.9 이상과 Clerk, Neon, Claude Console, 노션 계정이 필요합니다.

### 1. 설치

```bash
git clone https://github.com/mugigogo9487-prog/ai-news-app.git
cd ai-news-app
npm install
cp .env.example .env.local
```

### 2. 노션 데이터베이스 준비

1. [Notion Integrations](https://www.notion.so/profile/integrations)에서 Internal Integration을 만들고 토큰을 복사합니다.
2. 노션에 데이터베이스를 만들고 아래 속성을 추가합니다. 제목 외에는 선택 사항이며, 있는 속성만 채워집니다.

   | 속성 이름 | 타입 | 저장되는 값 |
   |---|---|---|
   | 자유 | 제목(Title) | 한국어 제목 |
   | `요약` 또는 `텍스트` | 텍스트(Text) | 한국어 요약 |
   | `카테고리` 또는 `분류` | 선택(Select) | 분류된 카테고리 |
   | `출처` 또는 `매체` | 선택(Select) | TechCrunch, The Verge |
   | 자유 | URL | 원문 주소 |
   | 자유 | 날짜(Date) | 발행일 |

3. 데이터베이스 오른쪽 위 `•••` → **연결(Connections)** 에서 만든 Integration을 추가합니다.

속성을 나중에 바꾸면 앱을 재시작해야 반영됩니다.

### 3. 환경변수 설정

`.env.local`에 값을 채웁니다. 비밀 키가 들어 있으므로 Git에 올리지 않습니다.

| 변수 | 값 |
|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | [Clerk 대시보드](https://dashboard.clerk.com)의 API Keys |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | `.env.example`의 값 그대로 사용 |
| `DATABASE_URL` | [Neon 콘솔](https://console.neon.tech)의 Connection string |
| `ANTHROPIC_API_KEY` | [Claude Console](https://platform.claude.com)의 API Keys |
| `CLAUDE_MODEL` | 선택. 기본 모델 대신 쓸 Claude 모델 ID |
| `NOTION_TOKEN` | 위에서 만든 Integration의 토큰 |
| `NOTION_DATABASE_ID` | 노션 데이터베이스의 URL 또는 32자리 ID |

### 4. 실행

```bash
npm run db:push   # 데이터베이스에 테이블 생성 (처음 한 번)
npm run dev
```

http://localhost:3000/dashboard 를 열어 로그인한 뒤 `뉴스 가져오기`를 누릅니다.

## 명령어

| 명령어 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 실행 |
| `npm run build` | 프로덕션 빌드 |
| `npm start` | 빌드한 앱 실행 |
| `npm run lint` | 코드 검사 |
| `npm run db:push` | `src/db/schema.ts`의 스키마를 데이터베이스에 반영 |
| `npm run db:studio` | 브라우저에서 데이터베이스 보기 |

## 폴더 구조

```text
src/
├── app/          화면, 서버 액션(actions/), API(api/)
├── components/   뉴스 카드, 버튼 등 화면 요소
├── db/           데이터베이스 스키마와 연결
├── lib/          RSS 수집, Claude 처리, 노션 저장
└── proxy.ts      Clerk 미들웨어
```

## 알아 둘 점

- **요금:** 새 기사마다 Claude API를 호출하므로 사용 요금이 발생합니다.
- **노션 데이터베이스 공유:** 노션 설정은 앱 전체에 하나입니다. 여러 사람이 로그인해 쓰면 누가 저장하든 같은 데이터베이스에 들어갑니다.
- **배포:** 노션 MCP 서버를 자식 프로세스로 실행하므로 일반 Node.js 서버가 필요합니다. Vercel 같은 서버리스 환경에서는 노션 저장 방식을 바꿔야 합니다.
- **처리 실패:** 처리하지 못한 기사는 `뉴스 가져오기`를 다시 누르면 재시도합니다. 기사 자체의 문제로 3번 실패하면 더 시도하지 않습니다.
- **짧은 요약:** TechCrunch 피드는 본문 대신 발췌문만 제공해 요약이 짧은 편입니다.

## 관련 문서

- [`PRD.md`](PRD.md): 요구사항
- [`ui.md`](ui.md): 화면 디자인 기준
- [`CLAUDE.md`](CLAUDE.md): Claude Code용 개발 안내와 코드 규칙
