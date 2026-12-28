# UI 가이드: AI 뉴스 수집기

화면을 만들거나 고칠 때 따르는 기준이다. 기능 요구사항은 `PRD.md`를 따른다. 현재 코드에 아직 반영되지 않은 내용은 [현재 코드와 다른 점](#10-현재-코드와-다른-점)에 모았다.

## 1. 원칙

- **읽기가 먼저다.** 제목과 요약이 가장 눈에 띄고, 출처·날짜·버튼은 그보다 약하게 표시한다.
- **색은 의미가 있을 때만 쓴다.** 바탕은 흰색과 회색(zinc)이고, 파랑·초록·빨강은 아래에 정한 용도로만 쓴다.
- **여백과 얇은 테두리로 구분한다.** 진한 그림자, 그라데이션, 장식용 아이콘은 쓰지 않는다.
- **같은 역할은 같은 모양으로 만든다.** 새 스타일을 만들기 전에 이 문서의 클래스를 재사용한다.

## 2. 메인 화면: 대시보드 (`/dashboard`)

```text
┌──────────────────────────────────────────────────────┐
│ AI 뉴스 수집기     뉴스  대시보드  카테고리 관리  (나)  │  헤더
├──────────────────────────────────────────────────────┤
│ AI 뉴스                              [뉴스 가져오기]   │  제목 + 주요 버튼
│                                                      │
│ (전체) (모델/연구) (제품/서비스) … (미분류) (+ 카테고리 추가) │  카테고리
│                                                      │
│ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐   │
│ │  뉴스 카드    │ │  뉴스 카드    │ │  뉴스 카드    │   │  카드 목록
│ └──────────────┘ └──────────────┘ └──────────────┘   │
└──────────────────────────────────────────────────────┘
```

위에서부터 헤더, 제목 줄, 카테고리, 카드 목록, 페이지 이동 순서를 지킨다.

| 영역 | 클래스 |
|---|---|
| 본문 | `mx-auto w-full max-w-6xl flex-1 px-4 py-6` |
| 본문(폼 위주 화면) | 위와 같고 폭만 `max-w-3xl` |
| 제목 줄 | `mb-6 flex flex-wrap items-center justify-between gap-4` |
| 카테고리 줄 | `mb-6 flex flex-wrap gap-2` |
| 카드 목록 | `grid gap-4 sm:grid-cols-2 lg:grid-cols-3` |

카드는 모바일에서 1열, `sm`(640px)부터 2열, `lg`(1024px)부터 3열이다. 기본 클래스는 모바일 기준으로 쓰고 넓은 화면만 `sm:`, `lg:`로 덧붙인다.

### 페이지 이동

카드는 한 페이지에 9개씩 보여주고, 목록 아래 가운데에 `Pagination`을 둔다.

- 주소는 `/dashboard?category=<id>&page=<번호>`다. 카테고리를 바꾸면 1페이지로 돌아간다.
- `처음` `이전` 1 ... 48 49 **50** 51 52 ... 100 `다음` `끝` 형태로 표시한다. 첫 페이지, 마지막 페이지, 현재 페이지와 그 앞뒤 2페이지를 보여주고, 번호가 이어지지 않는 곳에만 `...`를 넣는다.
- 1페이지에서는 `처음`과 `이전`을, 마지막 페이지에서는 `다음`과 `끝`을 비활성화한다(`aria-disabled="true"`, `opacity-60`).
- 현재 페이지에는 `aria-current="page"`를 넣는다.
- 한 페이지뿐이면 숨긴다.

## 3. 색상

Tailwind 기본 팔레트를 쓰고 임의의 색상값(`bg-[#...]`)은 넣지 않는다. 지금은 라이트 모드만 지원한다.

| 용도 | 클래스 |
|---|---|
| 페이지 배경 | `bg-zinc-50` |
| 카드·헤더 배경 | `bg-white` |
| 테두리 | `border-zinc-200`, 입력창과 버튼은 `border-zinc-300` |
| 제목 | `text-zinc-900` |
| 본문 | `text-zinc-700` |
| 안내 문구 | `text-zinc-600` |
| 출처·날짜 등 보조 정보 | `text-zinc-500` |
| 화면의 대표 동작 | `bg-blue-600 text-white` |
| 일반 확인 버튼, 선택된 카테고리 | `bg-zinc-900 text-white` |
| 카드의 카테고리 배지 | `bg-blue-50 text-blue-700` |
| 성공·저장됨 | `border-green-300 bg-green-50 text-green-700` |
| 오류·삭제 | `text-red-600` |

흰 배경의 글자는 `text-zinc-500`보다 연하게 쓰지 않는다. `text-zinc-400`은 대비가 낮아 읽기 어렵다.

## 4. 글자와 간격

| 용도 | 클래스 |
|---|---|
| 페이지 제목(`h1`) | `text-2xl font-bold` |
| 앱 이름 | `text-lg font-bold` |
| 카드 제목(`h2`) | `text-lg font-semibold leading-snug` |
| 카드 요약 | `text-sm leading-relaxed` |
| 버튼·입력창·안내 | `text-sm` |
| 배지·출처·날짜 | `text-xs` |

- 글꼴은 `font-sans`를 쓴다. 영문은 Geist, 한글은 시스템 글꼴로 표시된다.
- 간격은 요소 사이 `gap-2`, 카드 사이 `gap-4`, 영역 사이 `mb-6`, 카드 안쪽 `p-5`를 기본으로 한다.
- 모서리는 카드·대화상자 `rounded-xl`, 버튼·입력창 `rounded-lg`, 카테고리·배지 `rounded-full`이다.

## 5. 카테고리

순서는 `전체` → 사용자 카테고리 → `미분류` → `+ 카테고리 추가`다. 추가 버튼은 항상 맨 끝에 둔다.

| 상태 | 클래스 |
|---|---|
| 공통 | `rounded-full border px-3 py-1 text-sm transition` |
| 기본 | `border-zinc-300 bg-white text-zinc-700 hover:border-zinc-500` |
| 선택됨 | `border-zinc-900 bg-zinc-900 text-white` |
| 추가 버튼 | `border-dashed border-zinc-400 text-zinc-600 hover:border-zinc-600 hover:text-zinc-900` |

- 카테고리는 필터 주소(`/dashboard?category=<id>`)로 이동하는 `Link`이고, 추가는 `button`이다. 점선 테두리로 필터와 구분한다.
- 선택된 카테고리에는 `aria-current="page"`를 넣는다.
- 개수가 많으면 가로로 스크롤하지 않고 줄을 바꾼다. 모바일에서도 추가 버튼이 가려지지 않게 하기 위해서다.

```tsx
<button
  type="button"
  className="rounded-full border border-dashed border-zinc-400 px-3 py-1 text-sm text-zinc-600 transition hover:border-zinc-600 hover:text-zinc-900"
>
  + 카테고리 추가
</button>
```

### 카테고리 추가 대화상자

추가 버튼을 누르면 화면을 이동하지 않고 `<dialog>`를 `showModal()`로 연다.

- 내용: 제목 '카테고리 추가', 이름(필수, 30자), 분류 기준 설명(선택, 200자), `취소`와 `추가` 버튼
- 크기: `m-auto w-[calc(100%-2rem)] max-w-md rounded-xl bg-white p-5 backdrop:bg-black/40`
- 성공하면 닫고 목록 끝(`미분류` 앞)에 새 카테고리를 표시한다. 보고 있던 필터는 유지한다.
- 실패하면 닫지 않고 입력 내용을 유지한 채 입력창 아래에 오류를 표시한다.
- 추가한 카테고리는 이후에 가져오는 뉴스부터 적용된다고 안내한다.

이름 변경과 삭제는 `/categories` 화면에서 한다.

## 6. 뉴스 카드

```text
┌────────────────────────────┐
│ (모델/연구) TechCrunch · 날짜 │  배지, 출처, 발행일
│ 한국어 제목                  │
│ 한국어 요약 …                │
│                            │
│ 원문: Original title        │  원문 링크
│ [       Notion 저장       ] │
└────────────────────────────┘
```

| 요소 | 클래스와 규칙 |
|---|---|
| 카드 | `flex flex-col rounded-xl border border-zinc-200 bg-white p-5 shadow-sm` |
| 배지 | `rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700`. 카테고리가 없으면 '미분류' |
| 제목 | 자르지 않고 모두 표시 |
| 요약 | `flex-1`을 넣어 같은 줄의 버튼을 아래쪽에 맞춤 |
| 원문 링크 | `line-clamp-2 text-xs text-zinc-500 hover:underline`, 새 탭으로 열기 |

- 출처와 원문 링크는 모든 카드에 반드시 표시한다.
- 발행일이 없으면 날짜와 앞의 `·`를 함께 숨긴다.
- 카드 전체를 링크로 만들지 않는다. 안에 원문 링크와 저장 버튼이 따로 있기 때문이다.

| 노션 저장 상태 | 표시 |
|---|---|
| 저장 전 | `Notion 저장` 보조 버튼 |
| 저장 중 | `저장 중…`, 버튼 비활성화 |
| 저장됨 | `Notion에 저장됨 ✓`, 초록색, 노션 페이지로 이동하는 링크 |
| 실패 | 버튼을 다시 활성화하고 아래에 `text-xs text-red-600`으로 오류 표시 |

## 7. 버튼과 입력창

| 종류 | 클래스 | 사용처 |
|---|---|---|
| 대표 | `rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700` | 뉴스 가져오기. 한 화면에 하나만 |
| 기본 | `rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700` | 추가, 수정, 로그인, 다시 시도 |
| 보조 | `rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium hover:bg-zinc-100` | Notion 저장, 취소 |
| 삭제 | `text-sm text-red-600 hover:underline` | 카테고리 삭제 |
| 입력창 | `rounded-lg border border-zinc-300 px-3 py-2 text-sm` | 모든 텍스트 입력 |

비활성화된 버튼에는 `disabled:opacity-60`을 쓰고, 처리 중에는 문구를 `저장 중…`처럼 바꾼다.

## 8. 상태와 문구

| 상태 | 표시 |
|---|---|
| 불러오는 중 | `뉴스를 불러오는 중…` (`text-zinc-500`) |
| 뉴스 없음 | `아직 뉴스가 없습니다. '뉴스 가져오기'를 눌러 보세요.` |
| 필터 결과 없음 | `이 카테고리에 해당하는 뉴스가 없습니다.` |
| 수집 중 | 버튼 비활성화, `가져오는 중…` |
| 수집 완료 | `새 뉴스 5개 추가 · 이미 있음 15개` |
| 새 뉴스 없음 | `최근 24시간 동안 새로운 뉴스가 없습니다.` |
| 일부 실패 | 성공 결과를 먼저 보여주고 오류는 펼쳐 보게 함 |

- 빈 화면 상자: `rounded-lg border border-dashed border-zinc-300 bg-white p-10 text-center text-zinc-500`
- 문장은 '~합니다', '~하세요'체로 짧게 쓴다. 오류에는 가능하면 해결 방법을 함께 적는다.
- 버튼은 '추가', '저장'처럼 동작을 나타내는 말로 쓴다.

## 9. 접근성

- 키보드 포커스 테두리는 `globals.css`에서 모든 요소에 적용한다. `outline-none`으로 없애지 않는다.
- 입력창에는 `label`이나 `aria-label`을 붙인다. `placeholder`만으로 대신하지 않는다.
- 색만으로 상태를 구분하지 않고 문구를 함께 표시한다.
- 수집·저장 결과는 `role="status"`, 오류는 `role="alert"`로 알린다.
- 동작에는 `button`, 이동에는 `Link`나 `a`를 쓴다. 새 탭 링크에는 `rel="noopener noreferrer"`를 넣는다.

## 10. 현재 코드와 다른 점

반영하면 이 목록에서 지운다.

- **기존 뉴스 화면(`/`):** 대시보드와 같은 목록을 보여주지만 카테고리 추가 버튼, 페이지 이동, `aria-current`가 없다.
- **카테고리 관리 화면(`/categories`):** 입력창에 이름표가 없고, 저장 결과와 오류에 `role="status"`·`role="alert"`가 없다.
