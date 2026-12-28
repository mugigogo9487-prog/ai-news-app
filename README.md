# AI 뉴스 수집기

TechCrunch AI와 The Verge AI의 RSS 피드에서 뉴스를 가져와 Claude가 한국어로 번역·요약하고 카테고리별로 분류하는 앱입니다. 기사 카드에서 바로 Notion에 저장할 수 있습니다.

- **프레임워크**: Next.js 16 (App Router, Cache Components)
- **로그인**: Clerk
- **DB**: Neon Postgres + Drizzle ORM
- **번역·요약·분류**: Claude API (`claude-haiku-5-5`, 구조화된 출력)
- **Notion 저장**: 공식 Notion MCP 서버(`@notionhq/notion-mcp-server`)를 stdio로 실행

## 설정

### 1. 환경변수

```bash
cp .env.example .env.local
```

| 변수 | 얻는 곳 |
|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | [Clerk 대시보드](https://dashboard.clerk.com) → 앱 생성 → API Keys |
| `DATABASE_URL` | [Neon 콘솔](https://console.neon.tech) → 프로젝트 생성 → Connection string |
| `ANTHROPIC_API_KEY` | [Claude Console](https://platform.claude.com) → API Keys |
| `NOTION_TOKEN` | [Notion Integrations](https://www.notion.so/profile/integrations) → 새 Internal Integration |
| `NOTION_DATABASE_ID` | 저장할 Notion 데이터베이스의 URL 또는 URL의 32자리 ID |

### 2. Notion 데이터베이스 준비

1. 새 데이터베이스를 만들고 아래 속성을 추가합니다. 제목 속성 외에는 모두 선택 사항이며, 있는 속성만 채워집니다.

   | 속성 이름 | 타입 |
   |---|---|
   | (제목 속성, 이름은 자유) | Title |
   | `카테고리` | Select |
   | `출처` | Select |
   | `요약` 또는 `텍스트` | Text |
   | (아무 이름) | URL |
   | (아무 이름) | Date |

2. 데이터베이스 페이지 오른쪽 위 `•••` → **연결(Connections)** → 만든 Integration을 추가합니다.

### 3. DB 테이블 생성과 실행

```bash
npm install
npm run db:push   # Neon에 테이블 생성
npm run dev       # http://localhost:3000
```

## 동작 방식

- `뉴스 가져오기` → 최근 24시간 안에 발행된 기사를 가져오고, 이미 저장된 기사(URL 기준)는 건너뜁니다. 이어서 새 기사를 5건씩 Claude로 번역·요약·분류하고, 끝난 기사부터 카드로 보여줍니다. 실패하거나 중단된 기사는 다음에 버튼을 누를 때 다시 처리합니다(최대 3번).
- 처음 로그인하면 기본 카테고리 5개(모델/연구, 제품/서비스, 비즈니스/투자, 정책/규제, 기타)가 만들어집니다. `카테고리 관리`에서 추가·수정·삭제할 수 있으며, 변경 내용은 이후에 가져오는 뉴스부터 적용됩니다.
- 모든 데이터는 로그인한 사용자별로 분리됩니다.

## 주의

- Notion MCP 서버는 자식 프로세스로 실행되므로 `npm run dev` / `npm start`처럼 일반 Node 서버에서 동작합니다. Vercel 같은 서버리스 환경에 배포하려면 Notion MCP를 HTTP 모드로 따로 띄우는 방식으로 바꿔야 합니다.
- TechCrunch RSS는 본문 대신 짧은 발췌문만 제공하므로 TechCrunch 기사 요약은 짧은 편입니다.

# do_it_claude_test
