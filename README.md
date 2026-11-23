# dearby-web

Dearby 웹입니다. Next.js(App Router) 위에서 [디자인 시스템](https://github.com/fixabley/dearby-design-system) 부품을 쓰고, 화면 상태는 Zustand, 서버 데이터는 TanStack Query로 다룹니다.

## 실행

Node 26 이상이 필요합니다(`package.json`의 `engines.node`가 `>=26`). 운영(Vercel)은 이 범위 안에서 Vercel이 내는 가장 높은 major(지금 26.x)의 최신 판을 쓰고, 새 major를 내면 다음 배포부터 저절로 올라갑니다. CI는 최신 LTS(`lts/*`)의 최신 판을 받아 운영과 같은 major를 따릅니다.

```sh
npm ci                        # 디자인 시스템도 이때 받아 빌드한다
cp .env.example .env.local    # API 주소를 바꿀 때만
npm run dev                   # http://localhost:3000
```

| 명령 | 하는 일 |
| --- | --- |
| `npm run dev` | 개발 서버 |
| `npm run build` · `npm start` | 운영 빌드와 실행 |
| `npm run lint` | Oxlint(옛 eslint-config-next 규칙, FSD 계층 방향) |
| `npm run format` | Prettier로 모양을 고쳐 쓴다 |
| `npm run format:check` | 모양만 확인한다(CI · 커밋 훅) |
| `npm run typecheck` | Next 경로 타입을 만든 뒤 tsc 검사 |

- CI(`.github/workflows/ci.yml`)는 PR과 main 푸시에서 이 레포 전용 자체 호스트 러너로 npm ci, format:check, lint, typecheck, build를 돌립니다.

## 린트 · 포맷

- 모양은 Prettier가 맡습니다(`.prettierrc`): 한 줄 80자, 들여쓰기 2칸, 세미콜론, 작은따옴표(JSX 속성은 큰따옴표), 끝 쉼표 모두. 디자인 시스템과 같은 설정입니다. 코드 파일(js · jsx · mjs · cjs · ts · tsx · css)에만 쓰고, 문서(md · mdx) · 설정 파일(json · yaml) · html · 빌드 결과물 · 받아 온 파일(`public/`)은 건드리지 않습니다(`.prettierignore`). 판마다 모양이 달라질 수 있어 Prettier 버전은 고정합니다.
- Oxlint는 코드 문제만 봅니다(`.oxlintrc.json`): 옛 ESLint 설정(eslint-config-next core-web-vitals · typescript)이 켜던 규칙(React 훅 · React 컴파일러 · Next · 접근성 · TypeScript)과 FSD 계층 방향. 모양 규칙은 켜지 않아 Prettier와 겹치지 않습니다. 끄는 주석은 `// oxlint-disable-next-line 규칙 -- 까닭`으로 씁니다. `npm run lint -- --fix`로 고칠 수 있는 것은 고칩니다.
- 타입 검사는 TypeScript 7(`tsc`, Go로 다시 쓴 컴파일러)입니다. `next build`도 프로젝트의 같은 `tsc`를 불러 검사합니다(Next의 기본값, TypeScript 7에는 Next가 쓰던 JS API가 없다).
- 저장할 때: 편집기의 Prettier와 Oxlint 연동을 켭니다. IntelliJ는 Settings › Languages & Frameworks › JavaScript › Prettier에서 `Automatic Prettier configuration`, `Run on 'Reformat Code' action`, `Run on save`를 켜고, Oxlint는 Marketplace의 Oxc 플러그인을 깔아 저장할 때 고치기를 켭니다.
- 커밋할 때: `npm ci`(또는 `npm install`)를 하면 `prepare`가 커밋 전 검사 훅(`.githooks/pre-commit`)을 켭니다. 커밋할 때 전체 포맷 확인과 lint, typecheck를 돌리고, 하나라도 실패하면 커밋이 막힙니다. 포맷이 틀리면 `npm run format`으로 고칩니다.
- 모양만 바꾼 커밋은 `.git-blame-ignore-revs`에 적습니다. GitHub의 blame은 이 파일을 스스로 읽고, 로컬에서는 `git config blame.ignoreRevsFile .git-blame-ignore-revs`를 한 번 잡습니다.

## 환경 변수

`.env.local`에 적습니다. 이 파일은 커밋하지 않고(`.env.example`만 커밋), 비밀값은 레포에 두지 않습니다. 운영 값은 공개 값(`NEXT_PUBLIC_`)까지 모두 Vercel 프로젝트의 환경 변수(Production)에 있습니다(2026-11-11 결정, 바꿀 때는 Vercel CLI `vercel env`).

| 이름 | 기본값 | 설명 |
| --- | --- | --- |
| `API_ORIGIN` | `http://localhost:8080` | API 서버 주소(`/v1` 앞까지) |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | 없음 | 구글 웹 OAuth 클라이언트 id(공개 값). 비우면 구글 버튼과 One Tap을 쓰지 않고, 프로젝트 폼의 "Play Console에서 가져오기"도 숨긴다 |
| `NEXT_PUBLIC_APPLE_SERVICES_ID` | 없음 | 애플 Services ID(공개 값, Apple JS의 clientId). 비우면 애플 버튼을 숨긴다 |
| `NEXT_PUBLIC_DISCORD_CLIENT_ID` | 없음 | 디스코드 앱 Client ID(공개 값). 비우면 디스코드 버튼을 숨긴다 |
| `NEXT_PUBLIC_GITHUB_CLIENT_ID` | 없음 | GitHub OAuth 앱 Client ID(공개 값). 프로필 수정의 GitHub 연결과 프로젝트 폼의 "GitHub 연결하고 가져오기"에 쓰고, 비우면 연결 버튼을 숨긴다(아래 "외부 계정 연결" · "연결해서 가져오기") |
| `NEXT_PUBLIC_GITHUB_APP_CLIENT_ID` | 없음 | Dearby GitHub App의 Client ID(공개 값, 위 OAuth 앱과 다른 앱). 프로젝트 폼의 "비공개 · 조직 저장소 더 가져오기"에 쓴다 |
| `NEXT_PUBLIC_GITHUB_APP_NAME` | 없음 | 그 GitHub App의 이름(설치 주소 `github.com/apps/<이름>`에 쓴다). 위 Client ID와 둘 다 있어야 "비공개 · 조직 저장소 더 가져오기"를 보인다 |
| `NEXT_PUBLIC_BRANDFETCH_CLIENT_ID` | 없음 | Brandfetch Logo API client id(공개 값). 조직 로고 · 서버 자동 아이콘이 없으면 회사(`kind`가 `COMPANY`)만 홈페이지 도메인의 회사 로고를 img로 바로 불러온다(학교 · 정부기관은 교육청 · 기관 공용 주소라 상위 로고가 나와 부르지 않는다. 모르는 도메인은 404를 받아 첫 글자로). 대체 글자가 있는 Avatar 자리(조직 줄 · 머리 로고 · 상위 조직 드롭다운)만 쓰고, 64 썸네일은 디자인 시스템 Thumbnail에 대체 글자가 생기면 붙인다. 비우면 건너뛴다 |
| `NEXT_PUBLIC_VWORLD_KEY` | 없음 | 브이월드(VWorld, 국토교통부) 배경지도 인증키(공개 값). 장소 고르기 · 장소 지도의 타일에만 쓴다. 비우거나 타일이 오류면 OpenStreetMap 타일로 바꾼다. 키는 발급받을 때 등록한 도메인에서만 동작하므로 웹 도메인(운영 · 로컬 개발)을 서비스 URL로 함께 등록한다 |
| `NEXT_PUBLIC_FIREBASE_API_KEY` · `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` · `NEXT_PUBLIC_FIREBASE_PROJECT_ID` · `NEXT_PUBLIC_FIREBASE_APP_ID` | 없음 | Firebase 웹 앱 설정(공개 값). 이메일 · 휴대폰 인증에 Firebase 인증만 쓴다(#159 · #160). Analytics는 쓰지 않는다 |

- 브라우저는 같은 주소의 `/v1/*`를 부르고 Next가 `API_ORIGIN`으로 넘깁니다(`next.config.ts`의 rewrites). 브라우저가 보기에는 같은 출처라 CORS가 필요 없습니다.
- rewrites는 `next dev`·`next build`를 시작할 때 값을 읽어 빌드 결과에 넣습니다. 운영에서는 빌드할 때 `API_ORIGIN`을 줘야 하며, `next start` 때 바꾸면 반영되지 않습니다. 로그인 라우트 핸들러(`src/app/api/auth`)는 같은 `API_ORIGIN`을 실행할 때 읽습니다.
- `NEXT_PUBLIC_` 값도 빌드할 때 화면 코드에 들어갑니다. 비밀 값(디스코드 · GitHub Client Secret, 애플 키)은 웹에 두지 않고 서버에만 둡니다.
- Vercel은 main만 배포하고 PR · 다른 브랜치의 미리보기 배포는 하지 않습니다(`vercel.json`의 `git.deploymentEnabled`, 대시보드 Ignored Build Step "Only build production"과 함께. 2026-11-11 결정).
- Vercel에서 서버 쪽 코드(로그인 라우트 핸들러 · 서버 컴포넌트 · 동적 경로)는 서울(`icn1`)에서 돕니다(`vercel.json`의 `regions`, 대시보드의 Function Region보다 앞섭니다). API 서버가 한국에 있어, 기본값(`iad1`, 미국 동부)이면 서버에서 API를 부를 때마다 태평양을 오갑니다(#50). Hobby 요금제는 리전을 하나만 고를 수 있습니다. 브라우저의 `/v1/*` rewrites는 함수를 거치지 않아 이 설정과 상관없습니다.

## 구조(FSD)

```
src/
  app/        Next 경로만(레이아웃 · 페이지 · 공급자). 화면은 views에서 가져온다
  views/      화면. FSD의 pages 계층이며 Next의 pages와 겹치지 않게 views라 부른다
  widgets/    여러 화면이 쓰는 큰 덩어리(app-shell: 화면 머리·가운데 한 열·떠 있는 탭 막대)
  features/   사용자 행동(theme-mode: 화면 모드 고르기, auth: 로그인 시트와 제공자 흐름,
              create-profile: 프로필 만들기, inquiry: 지원팀 문의 시트, edit-profile: 프로필 수정과 사진 · 핸들 바꾸기 · GitHub 연결,
              edit-project: 프로젝트 만들기 · 고치기 · 지우기 시트와 프로필 수정의 프로젝트 묶음,
              match-queue: 맞춤 대기열 API(대기열 · 더 받기 · 신호) · 모달 · 대기열 카드,
              exchange-card: 내 QR과 일회용 교환 코드 · QR을 찍어 들어온 받기 · 나도 명함 주기, edit-card: 명함 이름 시트와 담을 항목 고르기,
              claim-guest-cards: 게스트로 받아 둔 명함을 로그인 직후 계정으로 옮기기,
              recruitment-alert: 열리면 알림 버튼과 행동 타일, activity-timeline: 활동 상세의 선발 과정 카드 · 일정 카드 · 트랙 고르기,
              open-program: 프로그램 만들기 · 수정 폼과 개설자 보기, open-activity: 활동(회차) 만들기 폼 · 일정 시트와 새 회차 열기 시트 · 회차 개설자 ⋯,
              join-activity: 앱 참여 막대와 확인 시트 · 지원서, manage-participants: 개설자 참여자 목록과 결정 시트,
              edit-questions: 호스트의 지원서 질문 편집, block-user: 다른 사람의 ⋯ 신고하기 · 차단하기, follow: 조직 · 시리즈 팔로우 단추와 팔로워 수,
              manage-teams: 호스트의 팀 나누기, my-team: 활동 상세의 팀 카드와 참가자의 팀 화면)
  entities/   업무 개체(session: 로그인 상태와 refresh·로그인·로그아웃·토큰 붙인 API 호출,
              profile: 프로필 API·핸들 규칙·링크 주소·프로필 머리, project: 프로젝트 API·행·상세,
              program: 서버 프로그램 모양·썸네일·조직 줄·종류 라벨·프로그램 조회·조직 화면의 프로그램 행·활동 상세의 프로그램 줄 링크,
              follow: 조직 · 시리즈 팔로우 API(페이지의 수 · 내 팔로우 · 취소),
              organization: 서버 조직 모양·조직 조회·프로그램 화면의 조직 줄(상위 조직 드롭다운)·조직 경로 줄·하위 조직 행,
              activity: 서버 활동 API·날짜 표기·구분 안내·상세 본문·모집 행,
              upload: 파일 올리기(올릴 주소 받기 → 저장소 PUT),
              participation: 내 활동 기록 · 앱 참여 신청 · 취소 · 신청자 목록 · 결정 · 지원서 질문과 답,
              assignment: 챕터 · 과제 · 제출 API와 상태 글 · 마감 덩어리,
              timetable: 시간표 · 내 일정 · 담기 · 내 시간표 · 오늘 API와 시각 글자,
              notification: 내 알림 · 안 읽은 수 · 읽음 · 알림 설정 API와 행의 종류 배지 · 열 곳,
              card: 명함 · 교환 코드 · 받은 명함 API와 담을 항목 목록 · 명함 화면 주소 · 내 프로필의 "내 명함" 줄,
              block: 회원 차단 · 프로필 신고 API와 USER_BLOCKED 문장,
              team: 팀 설정 · 팀 · 초대 · 팀 지원 · 팀 나누기 API와 팀 오류 문장)
  shared/     공용(api: fetch 감싼 함수·API 주소·오류 문장, lib: 미디어 쿼리·PKCE 값·지금 시각,
              ui: 제공자 로고·반응형 시트·확인 대화상자·불러오기 오류,
              core: 공용 코어(dearby-core)를 부르는 진입점)
```

- 계층은 아래로만 참조합니다: shared < entities < features < widgets < views < app. 위 계층을 `@/`로 부르면 Oxlint가 막습니다. 같은 계층은 막지 않으며, 지금은 `entities/profile` · `entities/project`가 토큰 붙인 호출을 위해 `entities/session`을 부릅니다.
- 조각마다 `index.ts`로 바깥에 쓸 것만 내보냅니다. `package.json`의 `sideEffects`(CSS만)로 index가 다시 내보내는 모듈 가운데 쓰는 것만 실립니다(#50). 실리는 단위는 파일이라, 다른 화면이 그리는 스켈레톤은 화면 · 폼과 다른 파일(`ui/skeletons.tsx` 등)에 둡니다.
- 부품 · 토큰 · 글꼴 · 다크 모드는 디자인 시스템 것을 그대로 씁니다. 웹에는 shadcn 부품(components.json)을 따로 두지 않습니다.
- 디자인 시스템 컴포넌트는 서버 컴포넌트에서도 그릴 수 있지만, `TopBar.Title`처럼 점으로 꺼내는 부품은 `'use client'` 파일에서 조립합니다.
- 웹 셸(`widgets/app-shell`, 2026-11-09 결정 #21): 사이드바 없이 모든 폭에서 화면 머리(`TopBar`)와 내용을 가운데 한 열(최대 680, 안쪽 좌우 24)로 두고, 탭 막대(디자인 시스템 `TabBar`)는 아래 가운데에 떠 있습니다. 막대는 iOS 26 시스템 탭 막대와 같은 모양입니다(2026-11-17 사용자 결정, 값은 iOS 시뮬레이터 실측: 높이 63 · 좌우 21 · 아래 21, 디자인 시스템 `TabBar`). 휴대폰 너비(768 미만)에서 아래로 스크롤하면 고른 탭 아이콘 하나의 작은 캡슐로 줄고(숨지 않는다) 위로 스크롤하거나 맨 위로 오면 펴집니다. 넓은 화면에서는 440까지만 넓힙니다(디자인 시스템 `FloatingBar` 폭). 스크롤은 페이지(문서) 전체가 하고(#27) 화면 머리는 위에 붙어 있습니다(sticky, 시안 상단 바의 배경: 라이트는 흰 .82 · blur 16, 다크는 흐림 없이 바탕색이 78%부터 투명해지는 그러데이션(#34)). 내용은 머리와 막대 뒤로 지나가고, 마지막 줄이 가리지 않게 아래 여백 120(시안 `.home`)을 둡니다. 초점 이동 · `scrollIntoView`로 올라온 요소가 머리 아래에 숨지 않게 `html`에 `scroll-padding-top: 76px`(`globals.css`)를 둡니다. 막대 아래 위치는 21과 iOS 아래 안전 영역 중 큰 값이고(`max(21px, env(safe-area-inset-bottom))`, `viewport-fit=cover`), 내용 아래 여백은 늘 막대 위로 32를 더 둡니다(#27). 페이지는 스크롤 · 폭 래퍼 없이 내용만 넘깁니다. 화면 머리 왼쪽은 화면 제목이고 홈만 워드마크(디자인 시스템 `Wordmark`의 머리용 작은 판, 높이 22의 SVG 그림이고 화면 읽기 이름은 "dearby")입니다(#27, 새 로고 #81). 하위 화면은 제목 왼쪽에 뒤로 가기 아이콘 버튼을 둘 수 있습니다(`AppShell`의 `back`: 디자인 시스템 `Button` plain · icon-sm와 `back` 아이콘, 이름 "뒤로"는 툴팁, 다른 화면으로 가는 동안은 그리지 않음). 지금은 프로필 수정만 씁니다(#80). 오른쪽 끝은 모든 화면에서 같은 고정 자리로(시안 ㉗-a), 로그인했으면 설정 · 알림(디자인 시스템 `GlassGroup`과 같은 유리 캡슐, 이름은 툴팁), 로그인하지 않았으면 로그인 버튼입니다(`features/auth`의 `AuthAction`). 화면 액션(수정)은 그 왼쪽이고 사이에 구분선을 둡니다. 화면 액션은 버튼 하나까지이고, 둘 이상이면 버튼을 모두 빼고 ⋯ 버튼 하나의 드롭다운(디자인 시스템 `DropdownMenu`)에 넣습니다(#52 사용자 결정, 아직 그런 화면은 없습니다). 프로필 수정의 저장은 머리가 아니라 바꾼 게 있을 때만 탭 막대 위 12에 막대와 같은 폭으로 올라오는 "변경 되돌리기" · "적용하기" 막대입니다(`AppShell`의 `floating`, 디스코드 설정의 저장 막대처럼, #65 사용자 결정). 막대가 있는 동안만 내용 아래 여백을 막대 높이와 간격(64 + 12)만큼 더 둡니다. 키보드로 아래쪽 칸에 초점이 가도 막대 뒤에 숨지 않게 문서(html)의 `scroll-padding-bottom`도 내용 아래 여백과 같은 값(`--content-bottom`, 셸이 `:root`에 둔다)입니다. 요소의 `scroll-margin`은 Chrome이 textarea 초점에서 보지 않아 쓰지 않습니다(#65). 로그아웃은 설정 안에만 있고 화면 머리에 다크 토글은 두지 않습니다(#39 사용자 결정).
- 스크롤바(#91, 시안 `.scr`): 마우스를 쓰는 기기에서 모든 스크롤 영역(문서, 홈의 칸, 상세 칸, 시트 · 대화상자 안, 맞춤 대기열)의 스크롤바는 폭 3 · 트랙 투명 · 알약 모양이고 스크롤하는 동안만 보입니다. 멈추고 0.7초(시안 값) 뒤부터 0.3초에 걸쳐 흐려지며(나타날 때는 바로, 동작 줄이기면 바로 사라짐), 색은 글자색 32%라 다크에서는 밝습니다. `shared/lib`의 `watchScrollbars`(`app/providers.tsx`에서 한 번)가 스크롤 중인 요소에 `data-scrollbar`를 달고 모양은 `globals.css`가 그립니다. 스크롤바 자리 3은 늘 잡혀 있어 보이고 사라질 때 내용 폭이 변하지 않습니다. 트랙은 시안처럼 머리와 탭 막대 자리를 비웁니다(문서는 위 76 · 아래 탭 막대 자리, 홈의 칸은 아래만). Firefox는 `scrollbar-width: thin`이라 폭을 브라우저가 정하고 트랙 여백이 없습니다. 터치 기기는 그대로입니다. 새 스크롤 영역은 따로 할 일이 없습니다.
- 홈(`/`, #83)의 배치 · 정렬 · 화면 전환 · 맞춤 대기열은 [홈 흐름](docs/flows/home.md)에 적습니다. 넓은 화면(768 이상, `shared/lib`의 `WIDE_QUERY`, Tailwind `md:`)의 홈은 두 칸이라 셸에 `split`을 넘깁니다: 셸 높이를 화면에 맞춰 칸마다 따로 스크롤하고, 폭 제한은 1456(칸마다 680)입니다. 모집 목록 둘과 활동 상세는 서버의 공개 활동 API(`GET /v1/activities`, `GET /v1/activities/{id}`, 토큰 없이 같은 출처 `/v1/*`)로 그립니다(#103, 자세히는 [홈 흐름](docs/flows/home.md) "데이터"). 맞춤 대기열은 서버의 오늘 묶음(`GET /v1/discover/queue`, 로그인)이고 반응은 서버 신호 API로 남깁니다(`features/match-queue`).
- 발견(`/discover`)의 묶음 · 한 줄의 단위 · 검색과 서버에 아직 없는 것은 [발견 흐름](docs/flows/discover.md)에, QR 탭(`/qr`) · 연락처 탭(`/contacts`) · 받은 명함(`/contacts/{id}`) · 내 명함(`/cards`, `/cards/{id}`) · QR을 찍어 들어온 교환(`/x#코드`)과 옛 주소(`/cards/mine` 등) 넘기기는 [명함 흐름](docs/flows/cards.md)에 적습니다. QR 그림은 의존성 없이 `shared/lib/qr.ts`가 만듭니다.
- 팀(활동 상세의 "팀" 카드, `/activities/{id}/team`, 팀으로 지원하기)은 [팀 흐름](docs/flows/team.md)에, 호스트 쪽은 [직접 개설 흐름](docs/flows/hosting.md) "팀(호스트)"에 적습니다.
- 챕터와 과제(활동 상세의 지금 할 일 · 커리큘럼 · 과제 시트, 호스트의 `/open/activities/{id}/assignments`)는 [챕터와 과제 흐름](docs/flows/assignments.md)에 적습니다.
- 활동의 시간표(`/activities/{id}/timetable`) · 활동 상세의 시간표 요약 · 홈의 "오늘"과 "오늘 시간표" · 내 시간표(`/timetable`)는 [시간표 흐름](docs/flows/timetable.md)에 적습니다.
- 활동 상세의 선발 과정 카드 · 일정 카드 · 트랙 고르기(서버의 타임라인 `GET /v1/activities/{id}/timeline`)는 [활동 상세 흐름](docs/flows/activity.md)에 적습니다. 타임라인이 없는 서버에서는 전의 일정 카드로 되돌아갑니다.
- 프로그램 화면(`/programs/{id}`)과 조직 화면(`/organizations/{id}`, #109)의 배치 · 데이터 · 상태 · 공유는 [프로그램 · 조직 흐름](docs/flows/program.md)에 적습니다. 머리(프로그램 · 조직 한 건)는 서버 컴포넌트가 받아 없는 id를 404로, 제목을 `{이름} · Dearby`로 만들고, 목록(활동 · 조직의 프로그램 · 하위 조직)은 클라이언트가 공개 API로 받습니다. 홈의 행 만들기(`feedRow` 등)는 두 화면이 함께 써서 `entities/activity/lib/rows.ts`에 있습니다.
- 메뉴 주소: 홈 `/`, 발견 `/discover`, QR `/qr`, 연락처 `/contacts`, 내 프로필 `/profile`(웹 시안 "주소 규칙", 탭 다섯 개는 2026-11-17 계약 "QR 교환"). 탭의 이름 · 아이콘은 디자인 시스템 `TabBar`의 기본 조립(`NAV`)이고 QR도 다른 탭과 같은 모양입니다. 탭 막대는 링크가 아니라 `router.push`로 가서 Next가 스스로 미리 받지 않으므로, 셸이 그려질 때 메뉴 주소를 `router.prefetch`로 미리 받습니다(#50). 메뉴 주소는 모두 정적이고 사용자 데이터는 화면에서 따로 불러와, 로그인해야 하는 주소도 미리 받아 둡니다. 경로 전환용 `loading.tsx`는 두지 않습니다: 미리 받은 경로에서는 보일 틈이 없고, React가 대체 화면을 한 번 보이면 300ms까지 붙잡아 두어 미리 받지 않은 동적 경로(프로젝트 상세)는 오히려 늦어졌습니다(#50 측정). 불러오는 동안은 화면마다 자기 스켈레톤을 그립니다. 미리 받기 전에 눌러 0.1초 넘게 도착하지 않으면, 셸이 이전 화면을 숨기고 도착 화면의 제목 · 탭 · 스켈레톤을 그립니다(#50). 가는 중인 주소는 `shared/lib`의 `startNavigation`으로 남기고(탭은 `router.push` 직전, 링크는 `onNavigate`), 주소별 도착 화면은 `app/pending-screens.tsx`에 적습니다. 화면을 더하면 그 링크의 `onNavigate`와 이 표를 함께 고칩니다. 메뉴 밖 주소는 프로그램 `/programs/{id}`, 조직 `/organizations/{id}`(위), 프로필 수정 `/profile/edit`, 다른 사람 프로필 `/users/{핸들}`(아래 "프로필"), 설정 `/settings`(차단한 사람 `/settings/blocks` 포함) · 알림 `/notifications`(아래 "설정"), 직접 개설 `/open` 아래(로그인 · 프로필 필요, [직접 개설 흐름](docs/flows/hosting.md))입니다.

### 그리기와 기능 나누기(#168)

2026-11-11 사용자 방침: UI 컴포넌트와 기능을 나누고 `'use client'`는 되도록 적게 둡니다. 동작은 바꾸지 않고 화면 단위로 옮깁니다.

- 데이터: 로그인 없이 보는 데이터는 가능하면 서버 컴포넌트가 받아(`API_ORIGIN` 절대 주소, 아래 "상태와 데이터") props로 넘깁니다. 로그인 사용자 데이터와 변경은 토큰이 브라우저에 있어 클라이언트의 React Query 커스텀 훅(`entities/*/api`)으로 받습니다.
- `'use client'`: 상호작용(상태 · 효과 · 이벤트 함수 · 브라우저 API)이 있는 잎 파일에만 둡니다. 화면 껍데기는 서버 컴포넌트로 두고 클라이언트인 `AppShell`과 잎을 조립합니다. 서버 컴포넌트는 클라이언트 컴포넌트에 함수 props(`onClick` · `onNavigate` 등)를 넘길 수 없어, 그런 곳은 그 부분만 잎으로 뺍니다. 점으로 꺼내는 디자인 시스템 부품을 쓰는 파일도 클라이언트로 남습니다(위 `TopBar.Title`). 오류 경계(`error.tsx`)는 Next가 클라이언트를 요구합니다.
- `ui/`: props를 받아 그리고 입력을 위로 넘기기만 합니다. `api` · `fetch` · `useQuery` · `useMutation`을 직접 쓰지 않습니다.
- 훅 자리: 서버 데이터 훅(React Query)은 `entities/*/api`, 화면 흐름 훅은 그 조각의 `model/`입니다(2026-11-11 조율 결정, FSD에서 서버 데이터 접근은 api 조각). 흐름이 없는 화면에 빈 껍데기 훅을 만들지 않습니다.
- `lib/`: 계산 · 검증 · 보일 문장 고르기 같은 순수 함수.

지금 어긋난 곳(옮기면 지웁니다, 후속 #178):

- 함수 props만 잎으로 빼면 되는 화면: `views/user-profile`의 `UserNotFoundPage`(홈으로 링크의 `onNavigate`). 같은 "홈으로" 링크가 활동 상세 · 맞춤 대기열에도 있어 잎 하나로 모을 후보입니다
- 보류: 홈 · 활동 상세 · 프로그램 · 조직은 열린 PR #141 · #143이 서버 데이터로 바꾸는 중이라 그 PR이 병합된 뒤에 봅니다

클라이언트로 두는 화면(2026-11-11 확인, 이유가 바뀌면 다시 본다):

- 로그인 사용자 데이터 화면: 내 프로필 · 프로필 수정 · 프로젝트 상세 · 설정 · 계정 · 연결된 로그인. 데이터를 토큰이 있는 브라우저에서 `entities/*/api`의 React Query 훅으로 받아 서버 컴포넌트로 옮길 수 없습니다
- 브라우저에서만 아는 값 · 한 번 도는 흐름: 알림 설정(`Notification.permission`), 디스코드 · GitHub 콜백(주소의 code를 읽어 로그인 · 연결하거나 연 창에 넘김), 이메일 인증 링크(Firebase)
- 오류 경계(`error.tsx`와 그 화면 `UserProfileError`): Next가 클라이언트를 요구합니다

## 상태와 데이터

- 화면 상태는 Zustand입니다.
- 화면 모드(`features/theme-mode`): 시스템 · 라이트 · 다크 세 값이고 기본은 시스템(`prefers-color-scheme`)입니다. 바꾸는 곳은 설정 › 화면 모드의 세 칸뿐입니다(화면 머리 토글은 #39 사용자 결정으로 뺐다). 고른 값은 `localStorage`(`dearby-theme-mode`, 시스템이면 지움)에 두어 새로 고치거나 다시 들어와도 남고, 다른 탭에서 고르면(storage 이벤트) 따라갑니다. 시스템인 동안에는 시스템 설정이 바뀌면 바로 따라갑니다. 문서 루트의 `.dk` 하나로 그리고, 첫 그림 전에 `<head>`의 짧은 스크립트가 저장한 값(없으면 시스템)이 다크면 `.dk`를 붙여 깜빡임이 없습니다. 저장소를 읽지 못하는 브라우저는 시스템을 따르고 고른 값은 그 탭에서만 남습니다.
- 서버 데이터는 TanStack Query입니다. `src/app/providers.tsx`의 `QueryClientProvider`가 앱을 감쌉니다. 불러온 데이터는 1분 동안 다시 부르지 않습니다(`staleTime`, #50). 웹에서 고친 것은 변경마다 캐시를 바로 고치거나 무효로 해 바로 보이고, 다른 기기에서 고친 것은 1분이 지난 뒤 화면을 열거나 창으로 돌아올 때 받습니다. 로그인한 사용자가 바뀌면(로그아웃 · 탈퇴 · 다른 계정으로 로그인) 쿼리 캐시를 모두 비워, 핸들 확인처럼 키에 사용자가 없는 답이 다음 사람에게 남지 않게 합니다.
- API는 `shared/api`의 `apiFetch`로 부릅니다. 브라우저 전용이고, 실패하면 status, 서버가 준 안내 문장(detail), 경우를 나누는 `code`를 담은 `ApiError`를 던집니다. 화면에 보일 문장은 `errorMessage`(detail이 있으면 그것)로 고릅니다.
- 로그인해야 하는 API는 `entities/session`의 `authorizedFetch`로 부릅니다. access token을 Bearer로 붙이고, 401이면 refresh한 뒤 한 번만 다시 보냅니다(access token은 1분). 함께 401을 받은 요청들은 먼저 refresh한 요청의 새 토큰을 씁니다.
- 쿼리는 4xx(404 `PROFILE_NOT_FOUND` 등)면 다시 시도하지 않고, 연결 실패 · 5xx만 두 번 더 해 봅니다(`providers.tsx`).
- 서버(서버 컴포넌트 · 라우트 핸들러)에서는 상대 주소를 쓸 수 없어 `shared/api`의 `API_ORIGIN`으로 절대 주소를 만들어 `fetch`합니다.

## 로그인

애플 · 구글 · 디스코드 세 가지입니다(서버 [로그인 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/auth.md)). 로그인 시트는 화면에 하나(`LoginModal`)이고, 좁은 화면(768 미만)은 아래에서 올라오는 바텀시트, 넓은 화면은 가운데 대화상자입니다(디자인 시스템 `Sheet` · `Dialog`, 핸들 바꾸기 시트와 함께 `shared/ui`의 `AdaptiveSheetContent`). 버튼 순서 · 문구 · 크기는 `features/auth/ui/LoginOptions.tsx` 한곳에서 정합니다.

- 화면 머리의 `로그인` 버튼이 시트를 엽니다.
- 로그인해야 하는 화면(QR · 연락처 · 내 명함 · 내 프로필 · 프로필 수정, `features/auth/config.ts`의 `SIGNED_IN_ONLY`. 주소가 글자 그대로 같아야 막으니 새 화면은 여기에 더한다. 프로젝트 상세처럼 `/projects/` 아래 주소는 모두 막는다. 받은 명함 `/contacts/{id}` · 명함 고치기 `/cards/{id}`도 같다): 로그인하지 않았으면 탭 막대에서 눌러도 이동하지 않고 시트를 엽니다. 로그인하면 그 화면으로 이어 가고, 닫으면 지금 화면에 남습니다. 주소로 바로 열면 내용 대신 로그인 버튼만 두고 그 위에 시트를 띄웁니다. 로그인했는지는 `entities/session`의 상태 하나로 판단합니다.
- 시트를 닫으면 연 버튼으로, 그 버튼이 없어졌으면(로그인하면 설정 링크로 바뀐다) 화면 머리 버튼으로 포커스를 돌립니다.

| 제공자 | 흐름 | 웹 주소 |
| --- | --- | --- |
| 애플 | Sign in with Apple JS 팝업. 시트를 열 때마다 `POST /v1/auth/apple/nonce`로 nonce를 받아 `AppleID.auth.init`에 그대로 넣고, 받은 identity token · code와 첫 허락 때의 이름을 `{idToken, nonce, code, displayName}`으로 보낸다. 버튼은 Apple JS가 그린다 | 없음 |
| 구글 | Google Identity Services 버튼(팝업)과 One Tap(아래 "구글 One Tap"). `POST /v1/auth/google/nonce`로 받은 nonce로 GIS를 설정하고, 받은 ID 토큰을 `{idToken, nonce}`로 보낸다. 버튼은 GIS가 그린다 | 없음 |
| 디스코드 | PKCE. 웹이 verifier · state를 만들어 디스코드 인가 화면으로 보내고, 돌아오면 state를 확인한 뒤 `{code, codeVerifier, redirectUri}` | `/auth/discord/callback` |

- 애플 · 구글 버튼은 각 회사 스크립트가 그려서 브랜드 규칙(로고 · 글자 비율 · 문구)을 지킵니다. 셋 모두 높이 40 캡슐 · 같은 폭이고, 다크에서는 애플 흰 버튼 · 구글 `filled_black`으로 다시 그립니다. 디스코드 버튼은 Blurple(#5865F2) 바탕에 디자인 시스템의 공식 디스코드 로고(`icon="discord"`, 흰색 `[--logo-color:#fff]`)로 그립니다(디자인 시스템 README "서비스 로고" 디스코드).
- 애플 웹 방식(`apple-web`, 서버 콜백으로 돌아오는 흐름)은 Android 앱용이라 웹은 쓰지 않습니다.
- 디스코드는 떠나기 전에 verifier · state와 돌아갈 화면을 `sessionStorage`(그 탭에만 남는다)에 두고, 콜백 페이지가 한 번 꺼내 씁니다. 로그인하면 떠났던 화면(메뉴에서 열었으면 가려던 화면)으로 갑니다.
- 서버가 그 제공자를 꺼 두면(503 `PROVIDER_DISABLED`) 버튼을 숨깁니다. 클라이언트 id 환경 변수가 비어 있어도 숨깁니다.

### 구글 One Tap

로그인하지 않았으면 홈(`/`)에서, 그리고 로그인 시트를 열 때 구글 One Tap(`google.accounts.id.prompt`)을 띄웁니다(`features/auth/model/google.ts`, `LoginModal`).

- GIS `initialize`는 페이지에 하나라(다시 부르면 마지막 설정만 남는다) 버튼과 One Tap이 같은 설정 · 콜백 · nonce를 씁니다. nonce(10분, 한 번만)는 증표를 받으면 바로, 9분이 지나도 버리고, 쓸 곳(홈 · 시트)이 있으면 새로 받아 다시 `initialize`합니다. 그러면 버튼은 다시 그리고 One Tap은 다시 띄웁니다.
- 받은 증표는 버튼이든 One Tap이든 같은 길로 로그인합니다. 로그인하면 시트를 닫고 가려던 화면으로 갑니다. 시트가 닫힌 홈에서 실패하면 시트를 열어 알립니다.
- 자동 로그인(`auto_select`)은 끕니다. 그래서 로그아웃할 때 `disableAutoSelect`도 부르지 않습니다.
- 닫으면 Google의 쿨다운을 따릅니다. FedCM이 아닐 때는 연달아 닫은 횟수에 따라 2시간 · 하루 · 일주일 · 4주 동안 띄우지 않고, FedCM(Chrome)은 브라우저가 기간을 정합니다. 구글로 로그인하면 풀리고, Chrome은 주소창의 자물쇠에서 권한을 재설정해 풀 수 있습니다.
- Chrome은 One Tap을 FedCM으로 브라우저가 그립니다(위치 · 크기를 바꿀 수 없다). `use_fedcm_for_prompt`는 Google 문서에 deprecated · 무시로 적혀 있어 넣지 않습니다. 버튼은 지금처럼 FedCM 없는 팝업입니다(`use_fedcm_for_button`을 켜지 않음).
- Safari · Firefox · iOS Chrome(ITP 브라우저)을 위해 `itp_support`를 켭니다. 이 브라우저들은 환영 화면에서 계속을 누르면 팝업이 열리는 다른 모양이고, 자동 로그인과 `context`(제목 문구)가 없습니다.
- 구글 세션이 없는 브라우저에서는 뜨지 않지만 nonce는 받습니다. 로그인하지 않은 방문자가 홈에 오면 nonce 요청이 하나씩 늘어납니다.
- One Tap도 Google 콘솔의 승인된 JavaScript 원본에서만 뜹니다(아래 "제공자 설정"). CSP를 걸게 되면 Google 문서대로 `https://accounts.google.com/gsi/`를 `connect-src` · `frame-src`에 넣어야 FedCM One Tap이 뜹니다.

### 토큰 보관(BFF)

로그인 교환 · refresh · 로그아웃은 브라우저가 서버를 직접 부르지 않고 이 웹의 라우트 핸들러(`src/app/api/auth`)를 거칩니다.

| 경로(모두 POST) | 하는 일 |
| --- | --- |
| `/api/auth/login/{google\|apple\|discord}` | 본문을 서버 `POST /v1/auth/{provider}`로 넘기고, 받은 refresh token은 쿠키에 넣은 뒤 `{accessToken, user}`를 돌려준다 |
| `/api/auth/refresh` | 쿠키의 refresh token으로 새 쌍을 받아 쿠키를 바꾼다. 서버가 401이면 쿠키를 지우고, 서버 오류 · 연결 실패면 쿠키를 남긴다 |
| `/api/auth/logout` | 서버의 refresh token을 무효로 하고 쿠키를 지운다 |

- 쿠키 `dearby_refresh`: httpOnly, SameSite=Lax, Path=`/api/auth`(이 경로에만 실린다), 90일(서버 refresh token 수명), 운영 빌드에서 Secure. 자바스크립트는 refresh token을 보지 못합니다.
- 쿠키 `dearby_provider`는 더 두지 않습니다(탈퇴 복구용이었다, #75). 이미 심어진 것은 로그아웃하거나 refresh가 401일 때 `dearby_refresh`와 함께 지웁니다.
- access token(1분)은 메모리(Zustand, `entities/session`)에만 둡니다. 새로고침하면 사라지고, 처음 열 때 `/api/auth/refresh`로 다시 받습니다.
- CSRF: 세 경로 모두 POST만 받고, `Origin`이 요청 받은 주소(`Host`, 프록시 뒤면 `X-Forwarded-Host`)와 다르면 403입니다.
- refresh token은 쓸 때마다 바뀝니다. 같은 브라우저의 탭들이 같은 쿠키로 동시에 refresh하면 늦은 쪽이 401을 받고 쿠키를 지우므로, refresh · 로그인 · 로그아웃은 Web Locks(`navigator.locks`)로 탭 사이에서도 하나씩 돕니다.

### 제공자 설정

실제 로그인에는 아래 등록과 값이 필요합니다. 키 값은 레포에 두지 않습니다. 로컬 주소의 포트는 실제로 띄운 웹 개발 서버의 포트와 같아야 합니다(`npm run dev`는 3000).

| 제공자 | 등록할 곳과 값 | 웹 환경 변수 | 서버 환경 변수 |
| --- | --- | --- | --- |
| 구글 | Google Cloud 콘솔 › API 및 서비스 › 사용자 인증 정보 › OAuth 클라이언트 ID(웹 애플리케이션) › 승인된 JavaScript 원본: `http://localhost`, `http://localhost:3000`, `https://<웹 도메인>`. 팝업 방식이라 리디렉션 URI는 쓰지 않는다 | `NEXT_PUBLIC_GOOGLE_CLIENT_ID` = 그 웹 클라이언트 id | `GOOGLE_CLIENT_IDS`에 같은 id(iOS · Android id와 쉼표로 함께) |
| 디스코드 | 개발자 포털 › 앱 › OAuth2 › Redirects: `http://localhost:3000/auth/discord/callback`, `https://<웹 도메인>/auth/discord/callback` | `NEXT_PUBLIC_DISCORD_CLIENT_ID` = Client ID | `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `DISCORD_REDIRECT_URIS`(위 Redirects와 글자 그대로 같은 값, 앱 scheme과 쉼표로 함께) |
| 애플 | Apple Developer › Identifiers › Services IDs › Sign in with Apple › Configure: Domains and Subdomains에 웹 도메인, Return URLs에 `https://<웹 도메인>/`(웹이 Apple JS에 넣는 redirectURI. https와 도메인만 되고 localhost · IP는 안 됨) | `NEXT_PUBLIC_APPLE_SERVICES_ID` = 그 Services ID | `APPLE_CLIENT_IDS`에 Services ID(웹에서 받은 identity token의 aud가 Services ID다. iOS 번들 ID와 쉼표로 함께), `APPLE_REDIRECT_URIS`에 Return URLs와 같은 `https://<웹 도메인>/`, `APPLE_TEAM_ID` · `APPLE_KEY_ID` · `APPLE_PRIVATE_KEY_PATH`(.p8 키, 애플 토큰 보관 · 폐기용) |

- 애플은 Return URL로 localhost를 받지 않아 로컬에서 실제 애플 로그인을 끝까지 하려면 https 터널(도메인)이 필요합니다.
- 애플은 code를 애플 토큰으로 바꿀 때 처음 인가 요청과 같은 `redirect_uri`를 요구합니다. 그래서 로그인 · 연결 본문에 Apple JS `init`의 `redirectURI`와 같은 값(`appleRedirectUri()`, `https://<웹 도메인>/`)을 `redirectUri`로 함께 보내고(#68), 서버는 그 값이 `APPLE_REDIRECT_URIS`에 있으면 교환에 씁니다(서버 #44). 목록에 없으면 400이라 서버에 환경 변수를 먼저 넣은 뒤 이 웹을 배포합니다. 교환이 실패해도 로그인은 되지만 애플 refresh token이 저장되지 않아 연결 해제 · 계정 삭제 때 애플 토큰을 폐기하지 못합니다.
- 구글 버튼이 출처를 확인할 수 있게 `Referrer-Policy`는 `strict-origin-when-cross-origin`(구글 권장, 브라우저 기본값)입니다. 이메일 인증 링크 페이지 `/verify-email`만 `strict-origin`(경로 · 쿼리는 어느 요청에도 실리지 않고 출처만 실림)과 `Cache-Control: no-store`로 덮습니다(`next.config.ts`에서 같은 키는 뒤 규칙이 이긴다). Firebase 링크의 `oobCode`가 그 주소의 쿼리에 있어서입니다. `no-referrer`로 하지 않은 까닭은 Referer를 보는 Firebase API 키의 웹사이트 제한 · 구글 로그인(GIS)의 출처 확인과 어긋날 수 있어서입니다(그 페이지가 로그인 시트를 띄울 수 있다). 그 페이지의 이동 링크는 클라이언트 이동(`next/link`)이 아니라 `<a href>`로 문서를 새로 열어, 이 정책이 탭에 남지 않게 합니다.

## 프로필

서버 [프로필 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/profile.md) · [프로젝트 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/project.md)를 씁니다. 시안은 메인 시안 ㉗ 내 프로필입니다.

| 주소 | 화면 | API |
| --- | --- | --- |
| `/profile` | 내 프로필(㉗-a): 프로필 머리 → 내 명함 줄 → 활동 이력("참여 중" · "지난 활동" 소제목 아래 홈과 같은 간결 행(`features/my-activities`의 `MyActivityRow`): 상태 글리프 · 진행 막대, 수료면 "수료", 본인이 남긴 수료면 "본인이 기록함", 누르면 활동. 참가자인 활동만이라 비면 묶음이 없다) → 프로젝트 목록(누르면 상세), 우상단 수정(360보다 좁으면 제목이 꺾이지 않게 연필 아이콘만, 화면 읽기 이름은 "수정"). 프로필이 없으면(404 `PROFILE_NOT_FOUND`) 처음 로그인 모달이 뜨고, 닫으면 다시 여는 버튼 | `GET /v1/profiles/me`, `GET /v1/profiles/me/activities`, `GET /v1/projects/me`, `POST /v1/profiles`, `GET /v1/profiles/handle/{handle}` |
| `/profile/edit` | 프로필 수정(㉗-b): 맨 위 사진(아래 "프로필 사진") · 핸들(누르면 바꾸기 시트 ㉗-c2) · 이름 · 직업 · 소개 · 연락처 · SNS · 링크, 기본 묶음의 직업 · 소개마다 공개 스위치(보이는 "공개"는 묶음 제목 줄 오른쪽 스위치 열 위에 한 번만이고 스위치마다의 이름은 "직업 공개"처럼 그대로, #58). 이름 · 직업 · 소개(와 그 공개)를 바꾸면 탭 막대 위로 "변경 되돌리기"(plain) · "적용하기"(primary) 막대가 올라옵니다(디자인 시스템 `ButtonGroup` glass, 탭 막대와 같은 캡슐, 짧게 올라오고 동작 줄이기면 움직이지 않음, #65). 되돌리기는 묻지 않고 마지막 저장 상태로(폼을 새로 그림), 적용하기는 저장하고 이 화면에 머물며 "저장했어요" 토스트를 띄우고 막대가 내려갑니다. 적용하기는 보낸 값을 새 기준으로 삼고 폼을 새로 그리지 않아, 입력 칸에서 Enter로 저장해도 초점과 모바일 키보드가 남습니다. 막대의 두 버튼은 누르면 막대가 사라지기 전에 초점을 화면 제목(h1, tabIndex -1)으로 옮깁니다(`focusScreenTitle`). 저장하지 못하면 폼 위 안내가 뜨고 막대는 남습니다. 저장하는 동안 두 버튼은 누를 수 없습니다. 머리의 뒤로 가기는 앞 화면이 무엇이든(설정에서 왔거나 주소로 바로 열었어도) 내 프로필로 갑니다. 이름 · 직업 · 소개에 저장하지 않은 변경이 있으면 확인 대화상자("프로필 수정 나가기", "저장하지 않은 내용이 사라져요", 취소 · 빨강 채움 "저장하지 않고 나가기")로 한 번 묻고, 저장하는 동안은 누를 수 없습니다(#80). 탭 막대 · 브라우저 뒤로 가기 · 새로 고침은 묻지 않습니다. 연락처 · SNS · 링크 묶음은 넣은 것만 줄(연락처는 아이콘 · 값, SNS는 로고 · 값, 링크는 이름 · 주소 \| 비공개면 자물쇠 \| 연필)이고 "연락처 추가" · "SNS 추가" · "링크 추가" 줄과 연필이 시트를 열며, 공개 여부도 시트에서 바꾸고 시트는 따로 바로 저장(아래 "연락처 · SNS · 링크 시트", #61 · #69 · #97). 아래 프로젝트 묶음(㉙-u)은 시트로 만들고 고치며 따로 바로 저장(아래 "프로젝트") | `POST /v1/uploads`, `PATCH /v1/profiles/me`, `PATCH · DELETE /v1/social-links/github`, `PATCH /v1/contacts/discord`, `GET /v1/identities/me` · `DELETE /v1/identities/discord`, 프로젝트 API |
| `/projects/{id}` | 프로젝트 상세(㉙-u7): 이름 · 기간 → 관련 앱 → GitHub 저장소, 우상단 수정(고치기 시트, 360보다 좁으면 내 프로필처럼 연필 아이콘만). 지금은 주인만 보고 403 · 404는 안내와 내 프로필로 | `GET · PUT · DELETE /v1/projects/{id}`, `GET /v1/related-apps/preview` |
| `/auth/github/callback` | GitHub 인가 뒤 돌아오는 주소. 연결을 마치면 프로필 수정으로 돌아가고, 실패하면 안내와 돌아가기 | `POST /v1/social-links/github` |
| `/verify-email?…oobCode=…` | 이메일 인증 링크(Firebase가 보낸 메일의 링크가 돌아오는 곳, 로그인하지 않아도 열린다). 읽자마자 주소에서 쿼리를 지우고 Dearby 로그인 · 프로필을 확인한 뒤 링크로 Firebase에 로그인해 서버에 ID 토큰을 보낸다(아래 "이메일 · 휴대폰 인증") | Firebase `signInWithEmailLink`, `POST /v1/profiles/me/email-verifications` |
| `/auth/discord/callback` | 디스코드 로그인과 연락처의 디스코드 연결이 함께 돌아오는 주소(아래 "외부 계정 연결") | `POST /v1/auth/discord`(로그인), `POST /v1/identities/discord`(연결) |
| `/users/{핸들}` | 다른 사람 프로필(㉗-i 교환 전): 주인이 공개로 켠 항목만. 비로그인도 본다. 로그인했고 그 사람의 명함을 받았으면(그 명함에 활동이 담겼으면) 아래 "참여 중인 활동" · "지난 활동"(본인이 남긴 기록은 "본인이 기록함", 브라우저에서 토큰으로 다시 받는다) | `GET /v1/profiles/{handle}`(서버는 토큰 없이, 활동은 브라우저에서 토큰으로) |

- 프로필 머리(`entities/profile`의 `ProfileSummary`): 디자인 시스템 `ProfileHeader`의 이름 · 가입 부품을 쓰고, 사진은 같은 크기(80)의 `Avatar`에 `imageUrl`을 넣어 그리며(`ProfileHeader.Avatar`는 주소를 받지 않는다) 없거나 불러오지 못하면 이름 첫 글자 원입니다. 그 밖에 3줄까지 자르는 소개와 아이콘 줄만 직접 그립니다. 아이콘 줄은 가입 줄 아래에 "연락처"와 "SNS" 두 묶음으로 나뉩니다(#97 사용자 결정): 묶음마다 라벨(프로필 수정의 묶음 제목과 같은 글자 계층: `Text` caption · muted) 바로 아래 원 버튼 가로 한 줄(디자인 시스템 `ButtonGroup` · `SocialLinks.Link`, 간격 10, 넘치면 줄바꿈)이고 그 아래 이메일 · 전화 줄이 이어집니다. 보일 칸이 없는 묶음은 라벨도 그리지 않고, 둘 다 없으면 아무것도 없습니다. 원 버튼 줄(role group)의 이름은 그 라벨입니다.
- 분류 기준: 메신저 · 통화가 주류면 연락처, 피드에 콘텐츠를 공유하면 SNS. 연락처는 디스코드(사용자 id가 있을 때만) · LINE · WhatsApp(서버 순서), SNS는 GitHub · LinkedIn · Behance · Pinterest · Threads · TikTok · Facebook · X · Instagram · Notion이고 그 끝에 사용자가 넣은 링크가 붙습니다. Instagram은 API에서는 연락처라 공개 여부도 연락처 것을 따르지만(보내고 받는 모양은 그대로) 화면에서는 SNS입니다. 분류는 `entities/profile/lib/link.ts`의 종류 → 묶음 표(`KIND_GROUPS`) 한 곳에 있고 프로필 수정의 묶음도 같은 표를 봅니다. 종류가 늘면 이 표에 한 줄을 더합니다. 묶음 안 순서는 연결한 계정(GitHub · 디스코드) 먼저, 연락처로 입력하는 LINE · WhatsApp, 사용자 이름을 입력하는 종류(서버 순서, 그 끝에 Instagram), 페이지 주소 Notion, 그다음 링크입니다. 이 순서는 입력 종류 목록(`ENTERED_SOCIAL_LINKS`)에서 만들어 소셜 링크 종류가 늘어도 아이콘 줄에서 빠지지 않습니다. 서비스는 모두 디자인 시스템의 서비스 로고(라이트 검정 · 다크 흰색으로 고정, X · Instagram · Threads · Facebook · TikTok · Notion · Behance는 디자인 시스템 #49 · #51, LINE · WhatsApp은 디자인 시스템 `cc43e9c`)로, 사용자가 직접 넣은 링크만 링크 아이콘으로 보이고, 말풍선은 이름입니다(Pinterest만 지침의 행동 유도 "Pinterest에서 보기"). 종류마다의 로고 · 말풍선도 같은 파일에 있습니다.
- 연락처 이메일 · 전화는 프로필 머리 아래 묶음 목록으로 보입니다(`ContactList`, 디자인 시스템 `ListGroup` · `ListRow`, 디자인 시스템 README "ListRow" 연락처 줄). 왼쪽은 종류 아이콘(`mail` · `phone` 청록), 가운데 값(길면 말줄임), 오른쪽에 따로 누르는 ↗(ListRow `action`, `Button` plain · icon-sm: 이메일 보내기 `mailto:` · 전화 걸기 `tel:`, 숫자와 `+`만 남긴다)입니다. 줄 전체는 값 복사이고(`onClick`), 종류 이름은 화면 읽기 전용 글자라 줄 버튼 이름이 "이메일 a@b.com 복사"로 들립니다. 복사했는지는 디자인 시스템 토스트(`toast`, 앱 공급자의 `Toaster` 하나, 탭 막대 위 24)로 알리고, 클립보드가 막혔으면 "복사하지 못했어요"로 알립니다. 토스트는 aria-live 영역이라 화면 읽기에도 읽힙니다. 줄과 ↗는 누르면 한 단계 진하게, 마우스를 올리면 살짝 칠해집니다. Instagram · 디스코드 · LINE · WhatsApp 연락처는 위 아이콘 줄에 있습니다(Instagram은 SNS, 나머지는 연락처 묶음): Instagram은 `https://www.instagram.com/{이름}`, LINE은 `https://line.me/R/ti/p/~{LINE ID}`(`/R/` 경로는 LINE이 앱으로 바로 여는 주소로 등록해 둔 묶음이라 앱이 깔려 있으면 앱이 열립니다. 개인 ID에 `~`를 붙인 꼴이 실기기에서 되는지는 서버 문서도 확인하지 못했습니다), WhatsApp은 `https://wa.me/{숫자}`(서버가 국제 형식 숫자만 저장합니다)로 값을 인코딩해 붙이고 다른 아이콘 링크처럼 새 탭에서 엽니다. 디스코드는 사용자 이름이 아니라 서버가 주는 디스코드 사용자 id(`externalId`, 숫자 문자열)로 `https://discord.com/users/{id}`(dearby-server #60). 다른 사람 프로필에는 디스코드를 공개로 켰을 때만 id가 옵니다. 서버가 인증한 이메일 · 전화(`verified: true`)는 화면 읽기 이름에만 "(인증됨)"이 붙습니다(`이메일(인증됨) a@b.com 복사`, 시안 ㉗-a에 표시가 없어 보이는 글자는 더하지 않았습니다). 인증한 전화는 서버에 E.164(`+821012345678`)로 저장돼 있어 국내 표기(`010-1234-5678`)로 바꿔 보이고(복사도 보이는 값, 전화 걸기 주소는 받은 값 그대로), 프로필 고치기에는 받은 값을 그대로 보냅니다(바꿔 보내면 400 `PHONE_CHANGE_REQUIRES_VERIFICATION`).
- 소셜 링크는 서버가 사용자 이름만 주고 주소는 웹이 붙입니다(`entities/profile/lib/link.ts`). 수정 화면은 입력 칸 앞에 주소 앞부분(`linkedin.com/in/`)을 보이고 사용자 이름만 받습니다. Threads · TikTok은 주소의 사용자 이름 앞에 `@`가 붙어(`https://www.threads.com/@이름`, `https://www.tiktok.com/@이름`) 입력 칸 앞부분도 `threads.com/@` · `tiktok.com/@`입니다. 저장한 값에는 `@`가 없고, 입력에 앞 `@`를 붙여도 서버가 하나를 뗍니다. Facebook은 사용자 이름이 없는 계정이면 숫자 사용자 ID를 넣고 같은 꼴(`facebook.com/{ID}`)로 붙입니다. 앞부분이 있는 칸(Instagram · LINE 연락처 포함)에 그 서비스의 프로필 주소를 통째로 붙여 넣으면 사용자 이름만 남깁니다(`usernameFromUrl`): 스킴 · `www` · `m` · `mobile`, 쿼리, 끝 `/`, 앞 `@`를 떼고, 옛 주소 `twitter.com` · `threads.net`, `/R/` 없는 LINE ID 공유 주소 `line.me/ti/p/~ID`(확인하지 못한 기억이라 실기기 확인 대기)와 Facebook `profile.php?id=숫자`도 받습니다. 사용자 이름 뒤에 경로가 더 있는 주소(공유 링크 · 글 주소)는 그대로 두어 서버가 알립니다. Notion만 페이지 주소를 받습니다. GitHub는 사용자 이름을 입력받지 않고 아래 "GitHub 연결"로 넣습니다.
- 고치기는 소셜 링크 · 링크 · 연락처를 배열 통째로 바꿉니다. 그래서 시트는 그 배열 하나만, 적용하기는 이름 · 직업 · 소개(와 공개)만 보내고(배열은 보내지 않는다), 본문은 `features/edit-profile/model/patch.ts`가 저장된 값에 바꿀 것만 얹어 만듭니다(바꾸지 않은 항목은 지금 공개 여부와 함께, 웹이 아직 모르는 종류도 남긴다). GitHub(소셜 링크)와 디스코드(연락처)는 연결해서 넣는 것이라 본문에서 늘 빼고 따로 부릅니다. 고치기는 모두 `useUpdateProfile` 하나로 차례대로(같은 scope) 보내고 본문은 보내는 순간의 캐시로 만들어, 시트 저장 직후 적용하기를 눌러도 앞의 것을 덮지 않습니다. 링크 시트는 연 때의 링크를 잡아 두고 보내는 순간 주소로 다시 찾아, 앞 지우기로 순서가 밀려도 다른 링크를 덮지 않고 이미 없으면 보내지 않습니다(본문 함수가 null). 값 한 칸을 넣는 시트(연락처 · 입력 종류 소셜 링크)는 `EntryForm` 하나로 그립니다. 링크 주소에 스킴이 없으면 `https://`를 붙여 보냅니다. 글자 수 · 줄 수는 서버가 보고 400의 안내 문장(detail)을 그대로 보입니다.
- 불러오는 동안은 항목 스켈레톤을 모아 그립니다: 내 프로필은 `ProfileSummarySkeleton`(디자인 시스템 `ProfileHeaderSkeleton` · `SocialLinksSkeleton`과 `ContactListSkeleton`)과 `ProjectRowSkeleton` 세 줄, 프로필 수정은 `EditProfileFormSkeleton`. 로그인 상태를 되찾는 동안에도 로그인 게이트가 내용을 그려 같은 스켈레톤이 보입니다. 영역마다 `shared/ui`의 `LoadingRegion`이 aria-busy와 화면에 안 보이는 role="status" 글자 하나로 "불러오는 중"을 알립니다(디자인 시스템 README "컴포넌트". status는 비운 채로 그린 뒤 채운다). `/users/{핸들}`은 서버에서 그려 넣지 않습니다.
- 처음 로그인 모달(`features/create-profile`의 `CreateProfileModal`, 앱 공급자에 하나): 프로필이 없으면 핸들 · 이름을 반응형 시트(좁으면 바텀시트, 넓으면 대화상자)로 받습니다. 로그인 직후(어느 로그인 수단이든 세션이 `signedOut` → `signedIn`)에는 로그인 시트가 닫힌 뒤(300ms, 시트 닫힘 150ms보다 길게) 열고, 프로필이 필요한 화면(내 프로필 · 프로필 수정 · 명함)에는 올 때마다 엽니다. 새로 고침으로 로그인 상태를 되찾은 것(`loading` → `signedIn`)은 로그인 직후가 아니라 이 화면들에서만 뜹니다. "나중에"나 바깥 누르기 · Esc(넓은 화면은 머리의 X)로 닫고, 만들면 닫고 있던 화면 그대로입니다. 로그아웃하면 닫습니다. 프로필이 있는지는 로그인 직후와 그 화면들에서만 확인합니다.
- 핸들은 웹이 형식(영문 소문자 · 숫자 · 밑줄 · 마침표 3~20자)을 먼저 보고, 맞을 때만 입력이 0.3초 멈추면 사용 가능 확인을 부릅니다. 입력은 소문자로 바꿔 둡니다.
- `/users/{핸들}`은 서버 컴포넌트가 불러 링크 미리 보기용 제목(이름 (@핸들)) · 설명(공개된 직업 · 소개)을 넣습니다. 핸들 형식이 아니면 부르지 않고 404입니다. 핸들은 소문자로 저장되므로 대문자가 섞인 주소(`/users/Doyun`)는 소문자 주소로 영구 리다이렉트(308)합니다(소문자로 바꿔 핸들 형식일 때만). 없는 핸들도 상태 404로 나가게 `loading.tsx`를 두지 않습니다(스트리밍이 먼저 시작되면 200이 된다). 페이지에서 `notFound()`를 던지면 Next 16.4는 404 화면을 서버 HTML에 넣지 않고 하이드레이션 뒤 그립니다(상태 404 · `noindex`는 그대로).
- `/users/{핸들}`은 검색 엔진 수집에서 뺍니다(`<meta name="robots" content="noindex, nofollow">`). 공개로 켠 연락처가 검색에 남지 않게 하려는 것이고, 링크 미리 보기용 제목 · 설명 · og는 그대로 싣습니다(robots 메타는 검색 크롤러에 적용된다고 Google이 밝히고, Meta · 카카오 스크랩 문서는 robots 메타를 다루지 않는다). 링크는 거의 사용자가 넣은 주소라 nofollow도 붙입니다. 없는 핸들 · 오류 화면은 Next가 `noindex`를 넣습니다. robots.txt로 `/users`를 막으면 크롤러가 noindex를 읽지 못하므로 막지 않습니다.

### 이메일 · 휴대폰 인증

서버 [이메일 인증 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/email-verification.md) · [휴대폰 인증 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/phone-verification.md)를 씁니다(#159 · #160). 둘 다 Firebase 인증(이메일 링크 · 문자 코드)을 마친 뒤 받은 ID 토큰을 서버에 보내는 방식이고, 서버가 토큰의 주소 · 번호로 프로필 연락처를 바꿔 인증됨 · 비공개로 둡니다. 흐름 · 결정 · 오류 문장 · 남은 확인은 [연락처 인증 흐름](docs/flows/contact-verification.md)에 있습니다.

- 연락처 시트의 이메일 · 전화는 값이 저장된 값과 다르면(처음 넣을 때 포함) 프로필 고치기 대신 인증을 시작합니다(서버가 고치기로 이 둘을 바꾸는 것을 400으로 막습니다). 이메일은 새 주소로 Firebase 이메일 링크를 보내고 시트가 "메일을 보냈어요"로, 전화는 번호를 E.164로 바꿔 문자 코드를 보내고(보이지 않는 reCAPTCHA) 시트가 코드 입력으로 바뀝니다. 같은 값의 공개 여부 바꾸기 · 지우기는 지금처럼 고치기입니다. 인증한 값은 서버가 비공개로 시작하므로 그때는 공개 줄이 없습니다.
- 인증 안 된 이메일 · 전화 줄은 "인증 안 됨"과 "인증하기"(같은 값으로 보내고 시트를 보낸 상태로 연다), 인증된 줄은 "인증됨"입니다. 진행 중인 인증은 시트가 아니라 연락처 묶음이 들고 있어 시트를 닫아도 남고, 줄의 "인증하기"를 다시 누르면 다시 보내지 않고 보낸 상태로 이어집니다(연필은 공개 여부 바꾸기 · 지우기를 가리지 않게 늘 입력으로 엽니다). 이메일은 이 브라우저에 보낸 주소를 남기고(보낸 계정의 것만 씁니다) 다른 탭의 인증 완료를 따라갑니다. 전화는 메모리입니다.
- Firebase는 `firebase/app` · `firebase/auth`만 씁니다(Analytics 없음). SDK는 인증을 시작할 때 동적으로 불러오고(`shared/lib/firebase.ts`), 로그인 상태는 브라우저에 남기지 않으며(`inMemoryPersistence`), 서버가 200을 준 뒤 Firebase 사용자를 지우고 로그아웃합니다(`currentUser.delete()`, 실패해도 화면은 성공). 공개 설정 네 값(`NEXT_PUBLIC_FIREBASE_*`)이 하나라도 없으면 인증은 시작하지 않고 "지금은 이메일을 바꿀 수 없어요"로 막습니다.
- 서버가 400 `EMAIL_CHANGE_REQUIRES_VERIFICATION` · `PHONE_CHANGE_REQUIRES_VERIFICATION`을 주면(다른 기기에서 인증해 바뀐 뒤 낡은 값을 보냄) 내 프로필을 다시 불러오고 안내합니다.
- 화면 구조: ui는 그리기와 입력 전달만 하고, 단계 상태 · 서버 · Firebase 호출 · 변환 · 오류 문장은 `model/` 훅과 `lib/` 순수 함수에 있습니다. `/verify-email`은 서버 컴포넌트이고 Firebase를 쓰는 부분만 잎 클라이언트 컴포넌트(`VerifyEmailFlow`)입니다.
- CSP는 지금 걸지 않았습니다(저장소에 없음). 걸게 되면 인증 화면에 필요한 출처는 `connect-src`에 `https://identitytoolkit.googleapis.com` · `https://securetoken.googleapis.com`, `script-src`와 `frame-src`에 `https://www.google.com/recaptcha/` · `https://www.gstatic.com/recaptcha/`(문자 인증의 reCAPTCHA)입니다. `popupRedirectResolver`를 쓰지 않아 `apis.google.com`과 authDomain의 iframe은 필요 없습니다. 가능하면 `/verify-email`과 프로필 수정 경로에만 열고, 구글 로그인(One Tap)의 출처는 위 "구글 One Tap"에 있습니다. 장소 지도(Leaflet)를 쓰는 화면은 `img-src`에 `https://api.vworld.kr`(브이월드 타일, 키가 있을 때)와 `https://tile.openstreetmap.org`(OSM 타일)가 필요합니다.

### 프로필 사진

프로필 수정 맨 위의 사진(시안 ㉗-b: 가운데 96 원, 아래 청록 글자 "사진 바꾸기")입니다(#139, 서버 [업로드 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/uploads.md) · 프로필 API "사진"). 사진은 이름처럼 늘 공개이고, 적용하기와 따로 고르면 바로 저장됩니다(`features/edit-profile`의 `PhotoField` · `model/photo.ts` · `lib/photo-image.ts`).

- 사진이 없으면 "사진 바꾸기"가 바로 파일 고르기(`accept="image/*"`)를 열고, 있으면 메뉴(디자인 시스템 `DropdownMenu`)로 "새 사진 고르기" · "사진 지우기"입니다. 시안에 지우기 표현이 없어 가장 작은 모양으로 더했습니다. 지우기는 다른 지우기처럼 확인 대화상자(빨강 채움)로 한 번 묻고 `PATCH /v1/profiles/me {imageUploadId: null}`입니다.
- 고른 파일은 브라우저에서 가운데를 정사각으로 잘라 한 변 1024 이하 JPEG(품질 0.9)로 만듭니다. 결과 크기의 캔버스 하나에서 자르고 줄이며(원본 크기 캔버스는 iOS Safari의 면적 상한에 걸린다), 투명한 부분은 흰 바탕입니다. EXIF 방향은 `createImageBitmap`의 `imageOrientation: 'from-image'`, 그것이 안 되는 브라우저는 `img` 요소(CSS 기본값 `image-orientation: from-image`)로 브라우저가 돌립니다. 열지 못하는 파일(HEIC를 열지 못하는 브라우저 등)은 "이 사진은 쓸 수 없어요"입니다.
- 순서: `POST /v1/uploads {purpose: "PROFILE_IMAGE", contentType: "image/jpeg", size}`(값은 코드에 고정, size는 만든 JPEG의 바이트 수) → 받은 `url`로 `PUT`(받은 `headers`만, `credentials: "omit"`, Authorization 없음) → `PATCH /v1/profiles/me {imageUploadId}` → 응답의 `imageUrl`로 그립니다. 저장은 `useUpdateProfile`(같은 scope)이라 적용하기 · 시트 저장과 차례대로 가고, 화면을 떠나도 끝나면 캐시가 바뀝니다.
- 서버 문서는 웹 서버(BFF)가 `POST /v1/uploads`를 부르라고 하지만 이 웹은 다른 API처럼 같은 출처 `/v1`(rewrites)로 부릅니다. 서버 문서의 까닭은 "서버가 CORS를 주지 않아 브라우저가 직접 못 부른다"인데 rewrites가 이미 같은 출처로 넘기고, access token은 브라우저 메모리에 있으며 BFF 쿠키는 `/api/auth`에만 실려 라우트 핸들러를 두어도 브라우저가 다른 용도로 부르는 것을 막지 못하기 때문입니다. 용도 확인은 서버가 붙일 때 합니다(다른 용도의 업로드 id는 `UPLOAD_NOT_FOUND`).
- 올리는 동안은 사진을 흐리게 하고 버튼을 막으며 "사진을 올리는 중"을 보이고 읽어 줍니다(`StatusText`). 끝나면 토스트 "사진을 바꿨어요" · "사진을 지웠어요"입니다.
- 실패하면 사진 아래 안내와 "다시 시도"입니다. 다시 시도는 저장(PATCH)이 연결 실패 · 5xx(502 저장소 오류)였으면 같은 업로드 id로 저장만 다시, 그 밖(`UPLOAD_NOT_FOUND` · `UPLOAD_MISMATCH` · PUT 실패 · 429 등)은 같은 사진으로 올릴 주소부터 새로 받습니다. 429 `UPLOAD_RATE_LIMITED`는 서버 문장(잠시 뒤 다시), PUT 실패(연결 끊김 · 저장소 CORS · 주소 만료 403)는 "사진을 올리지 못했어요. 연결을 확인하고 다시 시도해 주세요"입니다. 503 `STORAGE_DISABLED`면 그 탭에서 바꾸기를 숨기고(`shared/lib/disabled.ts`의 `storage`) 사진이 있으면 "사진 지우기"만 남깁니다(지우기는 저장소를 쓰지 않는다).
- 사진은 일반 `img`(디자인 시스템 `Avatar`, Radix)라 Next 이미지 설정 · 환경 변수가 없습니다. 내 프로필 · 다른 사람 프로필 · 설정의 사진 · 이름 카드가 같은 `imageUrl`을 그립니다. 공개 주소는 업로드마다 달라 캐시를 따로 비우지 않습니다.
- 저장소(S3) 버킷의 CORS에 이 웹의 출처(스킴 · 호스트 · 포트 글자 그대로, 운영 `https://dearby.wid.io.kr`, 로컬 `http://localhost:3000`)가 `AllowedOrigins`에, `PUT`이 `AllowedMethods`에, `content-type`이 `AllowedHeaders`에 있어야 합니다(서버 README "파일 저장소(AWS S3)"). 없으면 PUT이 CORS 오류로 끊겨 "사진을 올리지 못했어요"가 됩니다.

### 연락처 · SNS · 링크 시트

프로필 수정의 연락처 · SNS · 링크 묶음은 프로젝트 추가와 같은 "추가 줄 + 시트" 모양입니다(#61 사용자 요청 "소셜링크도 프로젝트 추가처럼", "링크추가도 마찬가지로", "모달에 입력완료되면 item 한줄씩 추가하고 옆에 수정아이콘 누르면 다시 모달", 연락처는 #69).

- 줄: 넣은 것만 디자인 시스템 `ListRow`(누르지 않는 줄)로, 연락처는 종류 아이콘(`mail` · `phone`, 화면 읽기 이름은 "이메일" · "전화", 디스코드 · LINE · WhatsApp은 로고) · 값(디스코드는 사용자 이름, LINE은 LINE ID, WhatsApp은 숫자만인 번호) 한 줄, SNS는 로고 · 값(주소 앞부분이 붙은 사용자 이름) 한 줄, 링크는 링크 아이콘 · 이름 · 주소 | 비공개면 자물쇠(디자인 시스템 `lock`, 화면 읽기 이름 "비공개", 공개인 줄은 표시 없음) | 연필(`Button` plain · icon-sm, 이름 "LinkedIn 고치기"). SNS 줄은 로고가 있어 서비스 이름 글자를 보이지 않고(#61 사용자 결정 "아이콘이 있는데 문자열 라벨이 필요하진 않을 것 같아") 로고 · 연필의 화면 읽기 이름으로만 둡니다. 공개 여부는 줄이 아니라 시트에서 바꾸므로 이 세 묶음에는 머리 "공개"가 없습니다(#61 사용자 결정 "공개 여부도 수정모달에서 처리하면 어때?"). 새로 넣은 항목은 비공개로 시작해 추가 직후 자물쇠가 보입니다. 묶음 이름과 분류는 프로필 보기의 아이콘 줄과 같은 종류 → 묶음 표(`entities/profile/lib/link.ts`)를 봅니다(#97): 연결한 디스코드는 연락처 묶음, 연결한 GitHub와 Instagram은 SNS 묶음의 같은 줄이고(Instagram 저장은 그대로 연락처 배열), 묶음 안 순서도 아이콘 줄과 같습니다. 링크는 5개까지.
- 추가 줄: "연락처 추가"(이메일 · 전화 · 디스코드 · LINE · WhatsApp 가운데 아직 넣지 않았고 넣을 수 있는 것이 있을 때, 꺾쇠 왼쪽에 그 종류의 아이콘) · "SNS 추가"(아직 넣지 않았고 넣을 수 있는 종류가 있을 때, 꺾쇠 왼쪽에 그 종류의 로고를 4개까지) · "링크 추가"(5개보다 적을 때). 디자인 시스템 `ListRow`의 오른쪽 칸은 줄어들지 않아 로고는 개수로 자릅니다.
- 시트(`ContactSheet` · `SocialLinkSheet` · `LinkSheet`, 좁으면 바텀시트, 넓으면 대화상자): 추가는 종류 고르기 → 값(연락처는 종류에 맞춘 키보드 · 자동 완성, SNS는 주소 앞부분 표시, 주소를 붙여 넣으면 이름만) · 공개 → 추가(값을 넣어야 누를 수 있다). 연락처 · 입력 종류 SNS의 값 · 공개 · 버튼은 같은 `EntryForm`이고, 종류 고르기(`KindChoice`)와 연결한 계정의 시트 내용(`Connected`)도 두 시트가 함께 씁니다. 공개는 입력 칸 옆이 아니라 따로 한 줄(`PublicRow`, #61 사용자 결정 "토글이 뭐하는 토글인지 라벨이 필요해"): "공개" 글자 | ⓘ(`info`, 이름 "공개 여부 안내", 누르면 디자인 시스템 `Popover`로 "공개를 끄면(자물쇠를 잠그면) 명함을 주지 않은 사람에게는 보이지 않아요") | 자물쇠 토글(디자인 시스템 `LockToggle`, 열림 = 공개, 잠김 = 비공개라 줄의 자물쇠와 같은 뜻, Lottie로 열리고 닫히며 동작 줄이기면 정지 그림만 바뀐다, #69)이고, 종류 고르기 목록은 낮은 화면에서 스크롤됩니다. GitHub · 디스코드를 고르면 연결 흐름(아래 "외부 계정 연결")입니다. LINE은 입력 칸 앞에 회색 `line.me/R/ti/p/~`를 두고 LINE ID를 받으며(앞의 `@` · `~`와 대문자는 서버가 떼고 소문자로 바꿔 저장하니 저장 뒤 응답 값을 그대로 보입니다), WhatsApp은 `inputMode="tel"` 칸에서 국제 형식 번호(`+82 10 1234 5678`)를 받습니다(서버가 `+` · 공백 · 하이픈 · 괄호를 떼고 숫자만 저장하며 0으로 시작하면 400이라 서버 문장을 그대로 보입니다. 그래서 저장한 줄 · 고치기에는 `821012345678`처럼 숫자만 보입니다). 두 종류 모두 미리 검사는 값이 비었는지뿐이고 형식 · 길이는 서버의 400 문장(detail)을 그대로 보입니다. WhatsApp 값은 전화번호라 공개를 켜면 번호가 드러나는데, 새 안내 글 없이 공개 줄의 기존 ⓘ만 둡니다(정할 것으로 남깁니다). 연필로 열면 같은 시트에 값이 채워지고, 바꾼 게 있을 때만 "변경 되돌리기" · "적용하기"(적용하면 저장하고 닫힌다)가 나타납니다(#65). 지우기는 아래 줄 왼쪽 끝의 정사각 휴지통입니다(디자인 시스템 `Button` outline · icon-lg · `trash`, 빨강, 옆 CTA와 같은 높이, 이름 "LinkedIn 지우기", #69 사용자 결정 "하단에 정사각형 크기의 버튼에 쓰레기통 아이콘이면 충분"). 바꾼 게 없으면 휴지통만, 바꾸면 그 오른쪽에 되돌리기 · 적용하기가 붙고 적용하기는 늘 오른쪽 끝입니다(휴지통을 오른쪽으로 옮기려면 `shared/ui/change-actions.tsx`의 JSX 순서를 옮겨 보이는 순서와 초점 순서를 같게 둡니다). 확인 대화상자로 한 번 묻고(빨강 채움 `destructive-fill`, 실패하면 그 대화상자에 "지우지 못했어요") 추가 시트에는 없습니다. 연결 종류는 휴지통 대신 연결 끊기 글자 버튼입니다. 연결 종류의 고치기 시트는 로고 · 이름 줄과 "공개" 줄, 연결 끊기이고, 공개를 바꾸면 같은 되돌리기 · 적용하기가 나타납니다. 시트를 닫으면 초점은 연 요소(연필 · 추가 줄)로 돌아가고, 연 요소가 사라졌으면(지움, 마지막 종류를 넣어 추가 줄이 빠짐) 그 묶음(fieldset · section)의 마지막 버튼으로 갑니다(웹의 모든 시트가 쓰는 `AdaptiveSheetContent`, 빼기 · 해제 · 연결하기처럼 `data-sheet-skip`을 단 버튼은 시트 안 시트면 바깥 시트 상자보다 뒤로 미룬다. 연 요소가 누를 수 없는 상태(지우는 동안의 휴지통)여도 사라진 것과 같이 다룬다). 시트의 변경 되돌리기는 누르면 사라지므로 초점을 휴지통으로 옮깁니다(휴지통이 없는 연결 계정 시트는 자물쇠 토글로, 폼을 새로 그리는 프로젝트 시트는 새 휴지통이 받는다). 추가 시트에서 "다른 ○○ 고르기"로 돌아오면 종류 목록의 첫 줄로 갑니다.
- 묶음은 위 폼 밖에 둡니다. 시트의 폼 제출이 React 트리를 따라 위 폼(적용하기)까지 올라가지 않게 하려는 것입니다.

### 프로젝트

서버 [프로젝트 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/project.md) 1단계(내 프로젝트)만 그립니다. App Store Connect · Play Console 앱 목록과 GitHub 저장소는 연결해서 가져올 수 있습니다(아래 "연결해서 가져오기", #79 · #89). 저장소의 역할 · 확인 · 기여 수는 서버가 저장할 때 정한 값을 그립니다(아래, #95). 미출시 표시와 남에게 보이기는 서버 2단계 뒤에 붙입니다(#38).

- 만들기 · 고치기는 화면이 아니라 시트입니다(`features/edit-project`의 `ProjectSheet`, 좁으면 바텀시트, 넓으면 폭 480의 대화상자이고 머리 아래만 스크롤). 시안 ㉙-u2가 프로필 수정 위 시트로 그리고 이 웹은 시안의 화면 · 시트 구분을 따릅니다. 프로필 수정에서 열어도 프로필 수정의 저장하지 않은 입력이 시트 아래 그대로 남습니다. 프로필 수정의 프로젝트 줄 · 프로젝트 추가와 상세의 수정이 같은 시트를 엽니다.
- 시트 안: 이름 · 작업 기간(시작 필수, 끝을 비우면 진행 중) · 관련 앱 · GitHub 저장소. 저장은 폼 통째(만들기 POST, 고치기 PUT)입니다. 만들기는 이름 · 시작이 있고 끝이 시작보다 앞이 아닐 때 누를 수 있는 "추가" 하나, 고치기는 아래 줄 왼쪽에 휴지통("프로젝트 지우기")이 늘 있고 바꾼 게 있을 때만 그 오른쪽에 "변경 되돌리기" · "적용하기"가 나타나며(#65 · #69) 추가 · 적용하면 닫힙니다. 관련 앱 · 저장소 추가는 그 위 시트(시안 ㉙-u8)이고, 하위 시트의 폼 제출이 바깥 폼으로 올라가지 않게 폼 밖에 둡니다.
- 연 · 월은 네이티브 select 두 개(연도는 2000년부터 올해까지, 저장된 값이 범위 밖이면 더함)입니다. `type="month"`는 Safari(macOS) · Firefox가 글자 입력으로 떨어져 쓰지 않습니다. select는 iOS · Android에서 시스템 고르기로 열리고 다크에서는 `color-scheme`을 따릅니다. 끝이 시작보다 앞이면 보내지 않고 알립니다.
- 관련 앱은 링크를 넣고 입력이 0.4초 멈추면 미리 보기를 부릅니다. App Store에서 찾으면 이름 · 아이콘 · 개발자와 출시, 찾지 못한 앱 · Google Play · 웹은 이름을 받습니다. 같은 앱은 서버가 바꾼 주소(미리 보기의 `url`)로 견줘 막습니다. 틀린 주소(400)는 서버 안내, App Store 조회 실패(502) · 연결 실패는 다시 시도입니다.
- 저장소는 서버와 같은 `소유자/저장소` 규칙과 대소문자를 무시한 중복을 먼저 봅니다. 관련 앱 · 저장소는 10개까지입니다. 내 역할은 고르지 않습니다(2026-11-10 사용자 결정, #95): 서버가 저장할 때 7일 안의 목록 · 기여 수 기록으로 정하고(`repositoryRole` `OWNER` · `CONTRIBUTOR` · null), 저장 본문의 저장소는 `{fullName}`뿐입니다. 저장소 줄(`RepositoryRow`)은 제목 아래에 역할(`verified`면 시안 꼴 "소유자 · 확인됨", 확인되지 않은 역할은 사용자가 고르던 때의 옛 값이라 "소유자"만, null이면 줄 없음)과 내 기여 수("내 커밋 128 · PR 12 · 이슈 5 · 11월 10일 기준", 얻지 못한 칸은 빼고 0은 보임, 센 적이 없으면 줄 없음. 시안에 없어 캡션 글자로)를 둡니다. 폼에 새로 넣은 저장소는 저장 전이라 역할이 없습니다.
- 캡슐은 출시(App Store에서 찾음, 민트)와 직접 입력(`appSource`가 `LINK`인 앱만, 흰 바탕 테두리)만입니다. 콘솔에서 불러온 앱(`PLAY_CONSOLE` · `APP_STORE_CONNECT`)과 웹이 모르는 값은 캡슐이 없습니다. 확인 값은 저장 응답으로만 정해지므로 폼에 막 넣은 앱은 넣은 길과 관계없이 `LINK`로 두고(콘솔에서 가져온 앱도 저장 전에는 직접 입력이 보이고 저장하면 사라진다), 미출시는 2단계 확인이 생긴 뒤 붙입니다. 관련 앱 · 저장소 줄은 그 링크(스토어 · 서비스 · GitHub 저장소)를 새 탭으로 엽니다. GitHub 로고는 저장소로 잇는 곳에만 씁니다(디자인 시스템 "서비스 로고").
- 저장하지 않은 입력이 있으면 닫기(넓은 화면의 X) · Esc · 바깥 누르기 모두 확인 대화상자(`shared/ui`의 `ConfirmDialog`)로 묻습니다. 지우기도 고치기 시트 아래 줄 왼쪽의 휴지통에서 확인 대화상자로 한 번 묻고, 상세에서 지웠으면 내 프로필로 갑니다. 확인 버튼은 지우기 · 저장하지 않고 닫기 모두 빨강 채움(`destructive-fill`)입니다(아래 "확인 대화상자"). 브라우저 `confirm`은 쓰지 않습니다. 새로 고침 · 브라우저 뒤로 가기는 프로필 수정처럼 막지 않습니다.
- 불러오는 동안 상세는 `ProjectDetailSkeleton`, 프로필 수정의 프로젝트 묶음은 줄 스켈레톤 두 개, 앱 미리 보기는 카드 스켈레톤을 `LoadingRegion`과 함께 그립니다.
- 내 프로필의 프로젝트 행(㉙-u0)은 관련 앱 아이콘을 3개까지 보이고 상세로 갑니다. 상세는 동적 경로라 Next가 기본으로는 미리 받지 않으므로, 행이 보이면 상세 전체를 미리 받습니다(링크의 `prefetch`, #50). 상세의 403(남의 프로젝트)은 "볼 수 없는 프로젝트예요", 404 · 400(id 모양이 아님)은 "찾을 수 없어요"입니다.
- 이 시트와 프로젝트 묶음의 누르는 줄(프로젝트 줄 · 앱 추가 · 저장소 추가)은 디자인 시스템 `ListRow`의 `onClick`입니다. 3e4adc4부터 줄(listitem) 안에 button을 둬 버튼으로 읽힙니다(디자인 시스템 #35).

### 연결해서 가져오기(App Store Connect · Play Console · GitHub)

프로젝트 폼의 앱 추가 · 저장소 추가 시트 맨 위에 가져오기 버튼이 있습니다(#79). 직접 입력은 그 아래에 그대로 있습니다. 서버 [Play Console에서 불러오기](https://github.com/fixabley/dearby-server/blob/main/docs/api/project.md) · [GitHub 저장소 목록·가져오기](https://github.com/fixabley/dearby-server/blob/main/docs/api/profile.md)를 씁니다.

- 버튼은 로그인 시트의 제공자 버튼과 같은 부품 · 크기입니다(`ImportButton`: 디자인 시스템 `Button`, 높이 40 캡슐, 같은 폭, 로고 18). GitHub는 지침이 허락하는 흑백(라이트 검정 바탕에 흰 마크, 다크는 반대)이고, 구글 로고는 디자인 시스템에 없어 Play Console 버튼은 글자만 있는 흰 면(`outline`)입니다.
- 앱 추가 "Play Console에서 가져오기": 구글 로그인과 같은 웹 클라이언트(`NEXT_PUBLIC_GOOGLE_CLIENT_ID`)로 Google Identity Services의 code 방식 팝업(`initCodeClient`, 범위 `playdeveloperreporting`)을 띄우고, 받은 code와 `redirectUri`(이 페이지의 origin, 끝 `/` 없음)를 `POST /v1/related-apps/google-play`로 보냅니다. GIS 스크립트는 로그인과 함께 한 번만 불러오고(`shared/lib/gis.ts`), 누른 순간에 팝업이 열리도록 시트가 열릴 때 미리 받습니다. 목록이 오면 같은 시트가 고르기로 바뀝니다.
- 앱 추가 "App Store Connect에서 가져오기"(#89, 시안 ㉙-u3 · ㉙-u3b · ㉙-u4 · ㉙-u6, `AppStoreConnectImport.tsx`): 같은 시트가 "App Store Connect로 확인"으로 바뀝니다. 개별 키 | 팀 키를 고르고 `.p8` 파일을 고르면 키 ID는 파일 이름(개별 키 `ApiKey_<키 ID>.p8`, 팀 키 `AuthKey_<키 ID>.p8`, 영문 대문자 · 숫자 8~20자: 팀 키는 10자, 개별 키는 12자를 실제로 봤다. 내려받으며 붙은 ` (1)` 같은 꼬리는 넘긴다)에서 읽어 키 ID 입력 칸에 채우고(이름을 바꾼 파일이면 고칠 수 있다), 못 읽으면 빈 칸으로 두고 알립니다(`StatusText`). 입력 칸은 같은 범위만 받습니다. 팀 키는 Issuer ID도 받습니다. "확인"을 누르면 브라우저가 WebCrypto로 ES256 JWT를 서명해(`lib/app-store-connect-token.ts`: 머리 `{alg, kid, typ}`, 개별 키는 `sub: "user"`, 팀 키는 `iss`, `aud: "appstoreconnect-v1"`, 수명 3분인데 기기 시계가 조금 빨라도 받게 `iat`는 30초 전 · `exp`는 2분 30초 뒤, `scope`는 앱 목록 요청 하나) `POST /v1/related-apps/app-store-connect {token}`으로 보내고 `{items: [{appId, bundleId, name, url}], truncated}`를 받습니다. 목록이 오면 시트가 "앱 고르기"로 바뀌고, Play Console 고르기와 같은 규칙(`PickList` · `PickRow`, 여러 개를 골라 "n개 추가", 남은 자리까지만)으로 고릅니다(2026-11-10 사용자 결정, 시안은 하나 고르기). 고른 앱마다 링크로 넣을 때와 같은 미리 보기(`GET /v1/related-apps/preview`)를 받아 넣고, App Store에 없거나(출시 전) 미리 보기가 실패하면 App Store Connect의 이름으로 넣습니다. App Store Connect에 이름이 없는 앱(`name`이 null)은 `bundleId`를 제목으로 보이고(둘 다 없으면 "이름 없는 앱"), 고르면 Play Console의 이름 없는 앱처럼 그 줄에서 이름을 받습니다. 이미 넣었는지는 App Store 주소끼리는 주소 글자가 아니라 앱 번호(`/id숫자`)로 봅니다(받은 주소는 나라가 없고 링크로 넣은 주소는 `/kr/app/이름/id…`일 수 있다). 링크로 넣을 때도 같은 판정을 씁니다(`lib/app-store-id.ts`). 시트를 닫기 시작한 뒤에 온 답(앱 목록 · 미리 보기)은 버리고, 확인하는 동안에는 키 종류를 바꿀 수 없습니다.
  - 키는 저장하지 않습니다: 파일 내용은 읽자마자 꺼낼 수 없는(`extractable: false`) `CryptoKey`로 바꿔 폼 상태에만 두고, `localStorage` · `sessionStorage` · 주소 · 로그에 남기지 않습니다. 시트를 닫거나 "링크로 추가하기"로 돌아가면 폼과 함께 사라집니다. JWT도 쿼리 캐시에 남지 않게 mutation 훅이 아닌 함수(`importAppStoreConnectApps`)로 보냅니다. 시안의 "PC에서 이어 하기" · 키체인 저장은 앱 것이라 웹에는 없습니다.
  - 화면 상태: PEM이 아닌 파일, 다른 종류의 키(RSA · P-384 · `EC PRIVATE KEY`), 키 ID를 못 읽은 파일 이름, 빈 목록, 일부만 가져옴(`truncated`), Apple의 거절(422 `APP_STORE_CONNECT_TOKEN_REJECTED`), 서버가 받지 않은 확인 요청(400 `APP_STORE_CONNECT_TOKEN_INVALID`), 횟수 제한(429 `APP_STORE_CONNECT_RATE_LIMITED`).
  - "키 발급 경로 찾는 법"은 확인 시트 위에 뜨는 시트입니다. 두 키 모두 맨 앞 단계는 "오른쪽 위 계정 메뉴에서 앱이 있는 팀으로 먼저 들어가요"이고 이 단계만 조금 굵게, 바로 아래에 실제 화면 캡처(`public/img/guide/asc-team-menu.png`, 이름 · 이메일 · 팀 이름을 가린 것)를 둡니다. 나머지 단계는 시안의 화면 캡처(`asc-*.png`)가 아직 없어 글만 있습니다. 개별 키의 경로는 실제 화면으로 확인했고(사용자 및 액세스 › 내 계정 › 개별 API 키), 팀 키는 팀 관리자만 만들 수 있어 만들라고 안내하지 않고 받은 키의 키 ID · Issuer ID를 확인해 고르게 이끕니다(2026-11-10 사용자 결정). "App Store Connect 열기"는 새 탭으로 개별 키는 `https://appstoreconnect.apple.com/access/users`(사용자 및 액세스), 팀 키는 `https://appstoreconnect.apple.com/access/integrations/api`(통합 › App Store Connect API)를 엽니다. 팀별 묶음과 출시 · 미출시 캡슐은 서버 응답에 그 값이 생긴 뒤 붙입니다.
- 저장소 추가: GitHub가 연결돼 있으면(내 프로필의 `socialLinks`) "GitHub Repository 가져오기", 아니면 "GitHub 연결하고 가져오기"입니다. 연결은 프로필 수정의 GitHub 연결과 같은 인가(같은 OAuth 앱 · `prompt=select_account` · PKCE · 콜백 주소 · `POST /v1/social-links/github`)인데, 폼의 입력이 사라지지 않게 화면을 떠나지 않고 팝업으로 받습니다(`shared/lib/oauth-popup.ts`). 팝업의 state는 `popup.`으로 시작하고, 콜백 페이지(`/auth/github/callback`)가 그 state를 보면 code를 `BroadcastChannel`(같은 출처끼리만 닿는다)로 연 쪽에 넘기고 창을 닫습니다. verifier는 연 쪽에만 있습니다. `window.opener`에는 기대지 않습니다(인가 화면이 COOP를 걸면 끊긴다). 사용자가 창을 그냥 닫은 것은 알 수 없어, 기다리는 동안 "GitHub 창에서 계속해 주세요"와 "그만두기"를 보입니다. Play Console도 구글 창을 기다리는 동안 같은 안내와 "그만두기"가 있고, 그만두었거나 시트를 닫은 뒤에 온 code는 서버에 보내지 않습니다. GitHub 인가 값(Client ID · 인가 주소 · `prompt` · 콜백 경로)은 프로필 수정의 연결과 함께 `entities/profile`의 `GITHUB_OAUTH` 한 곳에 둡니다.
- 저장소 고르기: 공개 저장소(`GET …/repositories?page=`, 최근 push 순, "저장소 더 보기"로 100개씩)를 먼저 보이고, GitHub App 설정(`NEXT_PUBLIC_GITHUB_APP_CLIENT_ID` · `NEXT_PUBLIC_GITHUB_APP_NAME`)이 있으면 "비공개 · 조직 저장소 더 가져오기"가 같은 팝업 인가(client id만 GitHub App의 것)로 `POST …/repositories`를 불러 맨 위에 합칩니다(이름이 같으면 한 번만). 비공개 저장소는 자물쇠로 표시합니다. 가져온 뒤에는 개수(서버가 일부만 읽었으면(`truncated`) "일부만 가져왔어요")를 보이고, 내어 준 저장소가 없을 때와 설치를 마쳤는데 돌아온 code를 쓰지 못했을 때만 "GitHub에서 저장소 고르기"로 설치를 안내합니다(이미 설치한 사람은 인가가 먼저다, 아래 "GitHub App 설치"). 쪽을 이어 붙일 때도 같은 이름(대소문자 무시)은 한 번만 둡니다.
- 검색(#95): 목록 위 검색 칸(디자인 시스템 `SearchBar.Input`과 같은 조립: `InputGroup` · 검색 아이콘 · 입력. 그 부품은 값을 받지 않아 직접 조립한다)에 넣은 글자가 든 `소유자/저장소`(대소문자 무시)만 보입니다. 검색하는 동안 남은 공개 목록 쪽을 하나씩 이어 받되 첫 쪽을 합쳐 5쪽(500개)에서 멈추고, 그 뒤는 "저장소 더 보기"로 받습니다(목록 · 가져오기는 사용자마다 10분에 30번이라 시트 하나가 자동으로 5번까지만 쓴다). 고른 것은 걸러져 안 보여도 남습니다. 찾는 것이 없으면 "찾는 저장소가 없어요. 직접 입력해 주세요", 받을 쪽이 남았으면 "불러온 저장소에는 없어요. 더 보기로 이어 찾거나 직접 입력해 주세요"를 알립니다. 검색 칸의 Enter는 고르기 폼을 보내지 않습니다.
- GitHub App 설정: Callback URL과 서버 `GITHUB_APP_REDIRECT_URIS`에 GitHub 연결과 같은 콜백 주소를 글자 그대로 둡니다(2026-11-10 사용자 결정): 운영 `https://dearby.wid.io.kr/auth/github/callback`, 로컬 `http://localhost:3000/auth/github/callback`. 앱 설정의 "Request user authorization (OAuth) during installation"을 켜 두어(Dearby 앱은 켜 두었다) 설치를 마치면 GitHub가 첫 번째 Callback URL로 `code` · `installation_id` · `setup_action`을 보냅니다. 끄면 이 주소로 돌아오지 않습니다.
- GitHub App 설치(#95): "GitHub에서 저장소 고르기"는 설치 주소(`https://github.com/apps/<이름>/installations/new`)를 팝업으로 열며 무작위 state(`popup.`으로 시작)를 `?state=`로 싣습니다(`shared/lib/oauth-popup.ts`의 `installInPopup`). 콜백의 state가 연 쪽의 것과 같을 때만 그 code를 `POST …/repositories {code, redirectUri}`(설치에서 시작한 인가라 PKCE가 없어 `codeVerifier` 없이, 서버 profile.md "설치 화면에서 돌아온 code")로 보내 바로 목록을 받습니다. state가 없거나 다르면 그 code는 버리고 "GitHub App 설치가 끝났어요. 다시 가져와 주세요"와 함께 "비공개 · 조직 저장소 다시 가져오기"에 초점을 줍니다(PKCE 팝업 인가는 사용자가 눌러야 띄운다). state 없이 돌아온 콜백 창은 "GitHub App 설치가 끝났어요. 이 창을 닫고 돌아가 다시 가져와 주세요"를 보이고 폼이 열린 탭에 알리며, 세션 refresh를 하는 창이라 스스로 닫지 않습니다. 조직 멤버가 요청만 보낸 경우(`setup_action=request`)는 "조직 소유자에게 설치를 요청했어요. 승인된 뒤 다시 가져와 주세요"입니다. 저장소 선택만 바꾼 경우(`setup_action=update`)는 설치와 같습니다. 팝업이 막히면 같은 자리가 state 없는 설치 주소의 새 탭 링크로 바뀝니다. 연결한 계정과 다른 GitHub 계정이면 409 `GITHUB_ACCOUNT_MISMATCH` 안내입니다. GitHub가 설치 뒤 인가를 거친 콜백에 state를 그대로 돌려주는지는 문서에 직접 문장이 없어 실제 GitHub App으로 확인하기 전입니다(돌려주지 않으면 늘 "다시 가져오기" 길로 간다).
- 팝업 콜백 창(경로가 콜백 주소이고 state가 `popup.`으로 시작할 때만)은 세션 refresh를 보내지 않습니다(`SessionBootstrap`): 창이 code를 넘기고 바로 닫히는데, 서버에서 refresh token이 회전된 뒤 새 쿠키를 받기 전에 닫히면 쿠키에 이미 쓴 토큰이 남아 폼을 쓰던 탭이 다음 refresh에서 로그아웃되기 때문입니다. 콜백 창은 연 쪽에 넘기기 전에 주소에서 `code`를 지웁니다(state는 남겨 이 판정이 그대로이게 한다).
- 고르기(`PickList` · `PickRow`): 줄마다 체크박스(줄 어디를 눌러도 고르고 화면 읽기에는 고른 상태로 읽힌다), 여러 개를 골라 "n개 추가". 이미 넣은 것은 고른 채로 막고 "이미 넣었어요", 남은 자리(10개 상한)를 다 고르면 나머지 줄을 막고 목록 위에 "n개까지 넣을 수 있어요…"를 알립니다(막힌 줄의 체크박스가 그 글을 설명으로 가리킨다). Play Console에 이름이 없는 앱은 고르면 이름을 받습니다(저장소는 고를 것이 이름뿐이다). 목록으로 바뀌면 초점은 목록 머리로, "링크로 추가하기" · "직접 입력하기"로 돌아오면 입력 칸으로 갑니다. Play Console · App Store Connect에서 가져온 앱은 저장 전 폼에서는 직접 입력이 보이고, 저장하면 서버가 콘솔 값으로 정해 캡슐이 사라집니다(위 "프로젝트" 캡슐).
- 기여 수(#95, 서버 profile.md "GitHub 기여 수"): 저장소를 넣으면(목록에서 고르든 직접 입력하든) 넣은 저장소들을 한 번에 `POST /v1/social-links/github/contributions {fullNames}`로 세어 줄에 "내 커밋 · PR · 이슈"를 보입니다(`model/contributions.ts`). 숫자는 저장 본문에 넣지 않고 서버가 센 기록을 저장할 때 붙입니다. 세는 동안은 숫자 자리에 캡션 스켈레톤과 화면 읽기 알림 "기여 수를 세는 중" 하나, 저장을 누르면 세는 요청이 끝나기를 기다렸다가 보냅니다(세기가 실패해도 저장은 한다). 얻지 못한 칸은 빼고, 세었는데 하나도 얻지 못하면 "세지 못함"입니다. 얻지 못한 칸이 있는 저장소(센 적 없는 옛 저장소 포함)가 있으면 묶음 아래 "기여 수 세기"(세어 본 뒤는 "기여 수 다시 세기")가 그 저장소들을 한 번에 셉니다. 사용자마다 10분에 5번이라 넣을 때와 누를 때만 부르고, 이 폼에서 이미 센 저장소를 다시 넣으면 부르지 않으며, GitHub를 연결하지 않았으면 부르지도 버튼을 보이지도 않습니다. 고치기에서 새로 센 숫자는 저장해야 붙으므로 바꾼 것으로 쳐 "적용하기"가 나옵니다. 볼 수 없는 저장소(`importRequired`)는 묶음 아래 "세지 못한 저장소가 비공개 · 조직 저장소면 저장소 추가에서 비공개 · 조직 저장소를 다시 가져온 뒤 세어 주세요. 이름이 바뀌었으면 새 이름으로 넣어 주세요"(서버는 넘기거나 이름을 바꾼 저장소의 옛 이름도 볼 수 없는 것으로 본다). 실패 안내(429 `GITHUB_CONTRIBUTIONS_RATE_LIMITED` · `GITHUB_RATE_LIMITED`, 404 `PROFILE_NOT_FOUND` · `SOCIAL_LINK_NOT_CONNECTED` · `GITHUB_ACCOUNT_NOT_FOUND`)는 `import-errors.ts`의 `countErrorMessage`입니다. 저장한 숫자는 상세에도 같은 줄로 보이고 끝에 센 날짜(`countedAt`, 해가 다르면 연도부터)를 붙입니다.
- 오류 안내는 `features/edit-project/model/import-errors.ts` 한 곳에 서버 code마다 둡니다(`APP_STORE_CONNECT_*`, `GOOGLE_PLAY_*`, `GITHUB_*`, `SOCIAL_LINK_NOT_CONNECTED`, 429는 "너무 자주 가져왔어요", 그 밖은 "잠시 뒤 다시"). 503 `PROVIDER_DISABLED`면 그 탭에서 그 버튼을 숨깁니다(`shared/lib/disabled.ts`: 구글 · GitHub · GitHub App 따로. GitHub 연결과 공개 저장소 목록은 같은 서버 설정이라 프로필 수정의 연결 버튼과 같은 기억을 쓴다). GIS 스크립트를 받지 못하면(오프라인 · 광고 차단) 팝업 차단과 따로 "Google 화면을 불러오지 못했어요…"로 알립니다. 바뀌면 읽어 줘야 하는 안내(기간 제안, 창 안내, 가져온 개수, 상한)는 `shared/ui`의 `StatusText`로 그립니다: 알림 영역이 먼저 DOM에 있고 글자가 나중에 바뀝니다. 팝업을 닫거나 동의를 거절하면 아무 말 없이 그대로 둡니다.
- 작업 기간 제안(`features/edit-project/lib/suggest-period.ts`, 규칙은 이 파일에만): 시작은 포크를 뺀 저장소의 가장 이른 만든 달(포크만 있으면 그 가운데), 저장소가 없으면 App Store 첫 출시 달(미리 보기의 `firstReleasedAt`). 끝은 가장 늦은 push가 최근 3달 안이면 진행 중, 아니면 그 달이고, 앱만 근거일 때는 진행 중입니다. 끝은 시작보다 앞서지 않습니다(push한 적 없는 포크는 마지막 push가 포크한 날보다 앞이라 시작과 같은 달로 본다). 기간이 비어 있거나 앞 제안 그대로면 넣을 때 바로 채우고 작업 기간 아래에 제안이라고 알리며, 사용자가 넣은 기간은 덮어쓰지 않고 제안과 "적용" 버튼만 보입니다. 저장소 · 앱을 빼도 기간을 스스로 바꾸지 않습니다. 날짜는 이 폼에서 가져온 저장소와 미리 보기로 넣은 App Store 앱에만 있고 저장하지 않습니다(저장한 프로젝트를 다시 열면 제안이 없다).

### 외부 계정 연결(GitHub · 디스코드)

프로필 수정은 GitHub(소셜 링크, 서버 [GitHub 연결](https://github.com/fixabley/dearby-server/blob/main/docs/api/profile.md#github-연결))와 디스코드(연락처, 서버 프로필 API "연락처" · 로그인 API "연결")를 PKCE로 연결합니다. 디스코드 로그인과 같은 짜임이고, 인가 주소 · 쿼리 · 콜백 · API · 409 안내만 제공자마다 두고 나머지는 `features/edit-profile/model/connect.ts` 한 곳에서 합니다. 연결은 소셜 링크 추가 시트에서 GitHub · 디스코드를 고르면 시작합니다(위 "연락처 · 소셜 링크 · 링크 시트"). 소셜 링크 묶음은 연결한 줄(GitHub · 디스코드)이 맨 위이고, 그다음 입력 종류 줄입니다. 연락처 묶음은 이메일 · 전화 · 디스코드 · LINE · WhatsApp입니다(#57 사용자 결정 "둘 다 아이콘으로"는 Instagram · 디스코드, 줄 + 시트는 #69, LINE · WhatsApp은 #97). 디스코드 · Instagram은 API에서는 연락처라 Instagram 저장 본문은 `contacts`로 보내고 디스코드 공개는 `PATCH /v1/contacts/discord`입니다.

- 연결 버튼: verifier · state를 만들어 `sessionStorage`(그 탭에만 남는다)에 두고 그 서비스의 인가 화면으로 보냅니다. GitHub는 scope 없이, 로그인돼 있어도 연결할 계정을 고르도록 `prompt=select_account`를 붙입니다. 디스코드는 로그인과 같은 Client ID · scope(`openid identify email`)입니다. 돌아오면 콜백 페이지가 state(디스코드는 `iss`도)를 확인하고, 로그인 상태가 되찾아지기를 기다린 뒤 `{code, codeVerifier, redirectUri}`를 보냅니다.
- 디스코드는 새 redirect URI를 포털 · 서버에 따로 등록하지 않으려고 로그인과 같은 `/auth/discord/callback`으로 돌아옵니다. 콜백 화면은 돌아온 state가 이 탭의 연결 요청과 같을 때만 연결(`POST /v1/identities/discord`)로 처리하고 연결을 시작한 화면(프로필 수정, 설정 › 계정. 떠나기 전 기록의 `returnTo`)으로 돌아가며, 아니면 지금처럼 로그인합니다.
- 디스코드 연락처는 입력하지 않고 연결한 계정의 사용자 이름을 보입니다. 연결이 없거나 사용자 이름을 아직 받지 못한 계정이면 줄이 없고 추가 시트에서 연결합니다. 같은 계정을 다시 연결하면 이름이 채워집니다.
- 연결 끊기(연필로 연 시트): GitHub는 소셜 링크만 끊습니다(`DELETE /v1/social-links/github`, 로그인 수단이 아니다). 디스코드 연락처는 따로 저장한 값이 아니라 로그인 · 연결 때 저장한 디스코드 계정(서버 `user_identities`)을 보여 주는 것이라, 끊기는 디스코드 로그인 수단 해제(`DELETE /v1/identities/discord`)와 같고 연락처에서도 빠집니다. 그래서 디스코드가 유일한 로그인 수단이면 끊지 않고 알림 대화상자(디자인 시스템 `Dialog`)로 "디스코드가 유일한 로그인 수단이라 끊을 수 없어요. 설정 › 계정에서 다른 로그인 수단을 먼저 연결해 주세요"를 보입니다(#61 사용자 요청). 연결된 로그인(`GET /v1/identities/me`)을 먼저 보고, 다른 탭에서 바뀌어 서버가 409 `LAST_SIGN_IN_METHOD`를 주어도 같은 알림이며, 이미 끊겼으면(404) 시트를 닫습니다.
- 떠나면 저장하지 않은 입력이 사라지므로, 적용하기로 보낼 본문이 처음과 다를 때만 연결 전에 확인 대화상자로 "저장하지 않은 내용이 사라져요"를 묻습니다. 브라우저 `confirm`은 쓰지 않습니다. 고친 게 없으면 바로 떠납니다.
- 새로 연결한 GitHub · 디스코드는 비공개로 시작합니다. 공개(고치기 시트의 적용하기)와 끊기는 화면의 적용하기와 따로 바로 저장됩니다. 끊어도 GitHub 쪽 앱 승인은 남습니다(서버 문서 "GitHub 연결").
- 실패 안내: 취소(`access_denied`), state가 다름, 409(GitHub `SOCIAL_LINK_ALREADY_CONNECTED` 다른 GitHub 계정이 연결됨, 디스코드 `IDENTITY_ALREADY_LINKED` 다른 Dearby 계정에 연결된 디스코드 · `PROVIDER_ALREADY_LINKED` 다른 디스코드 계정이 연결됨), 401(code 만료 등, 처음부터 다시), 400 · 502는 서버 안내 그대로. 503 `PROVIDER_DISABLED`면 그 탭에서 그 서비스의 연결 버튼을 숨깁니다. `NEXT_PUBLIC_GITHUB_CLIENT_ID` · `NEXT_PUBLIC_DISCORD_CLIENT_ID`가 비어 있어도 숨깁니다.
- 콜백 주소는 서버 `GITHUB_REDIRECT_URIS`와 GitHub OAuth 앱의 Authorization callback URL에 글자 그대로 있어야 합니다: 운영 `https://dearby.wid.io.kr/auth/github/callback`, 로컬 `http://localhost:3000/auth/github/callback`. 디스코드는 로그인의 redirect URI(위 "제공자 설정")를 그대로 씁니다. 그 밖의 주소(미리 보기 배포 등)에서는 연결할 수 없습니다.

### 디스코드 프로필 열기

프로필 머리 링크 아이콘 줄의 디스코드 아이콘은 웹 프로필 `https://discord.com/users/{사용자 id}`로 잇습니다(#66, `ProfileSummary`와 `entities/profile/lib/contact.ts`의 `discordAppHref`).

- 휴대폰 · 태블릿: 웹 주소를 그대로 엽니다. discord.com의 유니버설 링크 · 앱 링크로 앱이 있으면 앱이 열립니다.
- PC(Chromium 계열 브라우저, macOS · Windows · Linux): 누르면 앱 주소 `discord://-/users/{id}`를 먼저 열고(브라우저가 "Discord을(를) 여시겠습니까?"를 묻는다) "디스코드 앱으로 열어요" 토스트에 "브라우저에서 열기"(웹 프로필을 새 탭) · "닫기"를 둡니다. 행동 버튼이 있는 토스트라 스스로 닫히지 않습니다(Material 3 스낵바 접근성 "Snackbars with actions shouldn't auto-dismiss"). 앱이 설치됐는지는 알 수 없어(브라우저가 막는다) 보지 않습니다.
- `discord://-/…`는 디스코드가 문서로 밝힌 형식이 아닙니다(커뮤니티 패키지 discordprotocolurls의 설명). 앱이 없거나 형식이 바뀌어 열리지 않으면 Chromium은 열기 창 없이 콘솔 오류만 남기고(Chromium `external_protocol_handler.cc`) 토스트의 브라우저 열기가 남습니다.
- Firefox · Safari는 웹 주소 그대로입니다. Firefox는 처리기가 없는 프로토콜이면 오류 화면으로 바뀔 수 있고(`unknownProtocolFound`), Safari는 확인하지 못했습니다. 브라우저 · 기기는 User-Agent Client Hints(`navigator.userAgentData`의 Chromium 브랜드 · mobile · platform)로 가립니다. iPadOS는 Mac으로 보이지만 브라우저가 모두 WebKit이라 이 정보가 없어 휴대폰처럼 웹 주소를 엽니다.
- 링크 주소는 웹 주소 그대로라 보조키(⌘ · Ctrl · Shift · Alt)와 함께 누르기, 가운데 누르기, 오른쪽 메뉴는 새 탭으로 엽니다. 화면 읽기 이름은 디자인 시스템 `SocialLinks.Link`가 붙이는 "디스코드 (새 탭)" 그대로입니다(웹 주소가 실제 도착지이고 앱 열기는 토스트가 알린다. 디자인 시스템에 누르기 · 이름 바꾸기 자리가 생기면 다시 본다).

## 설정

시안 ㉗-h 설정 · ㉗-c 계정 · ㉗-c2 핸들 바꾸기 · ㉗-d 알림 · ㉗-f 화면 모드를 웹으로 옮겼습니다(#39). 화면은 `views/settings` 한 조각에 모았고, 네 주소 모두 로그인해야 열립니다(`SIGNED_IN_ONLY`). 설정은 프로필 없이도 쓰므로(로그아웃 · 화면 모드) 처음 로그인 모달이 뜨는 화면(`PROFILE_REQUIRED`)에는 넣지 않았습니다.

| 주소 | 화면 | API |
| --- | --- | --- |
| `/settings` | 설정(㉗-h): 사진 · 이름 카드(누르면 프로필 수정, 프로필이 없으면 프로필 만들기) → 계정 설정 · 소속 · 차단한 사람 → 환경설정(알림 · 캘린더 구독 · 화면 모드, 지금 값) → 리소스(지원팀 문의하기: 문의 시트, 아래 "지원팀 문의") → 로그아웃 → 바닥 줄 버전과 이용약관(`/terms`) · 개인정보 처리방침(`/privacy`) · 오픈소스 라이선스(`/licenses`) 링크(페이지는 #40) | `GET /v1/profiles/me` (문의 시트: `POST /v1/inquiries`) |
| `/settings/account` | 계정(㉗-c): 핸들(누르면 바꾸기 시트 ㉗-c2) → 연결된 로그인 → 계정 삭제 → 가입일(프로필을 만든 날) | `GET /v1/identities/me`, `POST /v1/identities/{apple\|google}`, `DELETE /v1/identities/{provider}`, `PATCH /v1/profiles/me`, `DELETE /v1/users/me` |
| `/settings/theme` | 화면 모드(㉗-f): 시스템 · 라이트 · 다크 세 칸(미리 보기 · 이름 · 라디오, 디자인 시스템 `RadioGroup`). 고르면 바로 바뀌고 기억한다(위 "상태와 데이터") | 없음 |
| `/settings/calendar` | 캘린더 구독: 구독 주소 칸(읽기만) · "주소 복사" · "캘린더 앱에서 열기"(`webcalUrl`), "주소를 아는 사람은 내 일정을 볼 수 있어요", Google 캘린더 "URL로 추가" 세 걸음(그 화면 링크), 들어가는 일정(확정 활동의 일정 · 선발 중의 지금 단계와 발표 예정일 · 찜의 지원 마감일), 아래 "새 주소 만들기"(빨강 채움 확인 "지금 주소는 바로 못 쓰게 돼요…"). 활동 상세 일정 카드의 "합격하면 일정이 내 캘린더에 자동으로 들어가요"도 이 화면으로 가는 링크다 | `GET · POST /v1/calendar-feeds/me` |
| `/settings/blocks` | 차단한 사람: 최근에 차단한 순, 줄마다 "풀기". 차단은 다른 사람의 ⋯에서 한다([명함 흐름](docs/flows/cards.md) "신고와 차단") | `GET /v1/blocks/me`, `DELETE /v1/blocks/{handle}` |
| `/settings/notifications` | 알림(㉗-d): 종류마다 앱 푸시 스위치(모집 › 새 모집 알림 `newRecruitment`, 내 활동 › 선발 결과 묻기 `stageQuestion`, 바로 바뀌고 실패하면 되돌림)와 이 브라우저의 알림 권한 상태(허용됨 · 차단됨 · 아직 묻지 않음 · 지원하지 않음). 행사 진행 중 표시(`eventInProgress`)는 Android 앱 것이라 두지 않는다 | `GET · PATCH /v1/notification-settings/me` |

- 웹에 두지 않는 것(사용자 결정): 권한(캘린더 · 사용 통계 · 광고 데이터) · 스토어 리뷰는 앱 기능. 패스키는 서버에 없습니다.
- 웹 푸시(FCM)는 하지 않습니다(2026-11-17 조율 결정). 구독 없이 권한부터 물으면 한 번뿐인 허락을 쓸데없이 쓰므로 권한을 묻지 않습니다.
- 들어가는 곳: 모든 화면 머리 오른쪽 끝의 설정 버튼(로그인했을 때, 위 "구조"의 웹 셸). 옆의 알림 버튼에는 안 읽은 수 배지(빨강 `Badge` count, 99개 넘으면 "99+", 화면 읽기 "알림, 안 읽음 n개", `GET /v1/notifications/me/unread-count`를 1분마다 · 창으로 돌아올 때)가 겹치고, 누르면 알림 목록 `/notifications`(시안 ㉗-g)로 간다. 이 주소도 로그인해야 열린다.
- 알림 목록(`GET /v1/notifications/me`, 20개씩 "이전 알림 더 보기", id로 겹친 것 거르기): 보낸 날(서울) 소제목(`DayHeader`) 아래 디자인 시스템 `NotificationRow`(안 읽음 점 · 그림 원과 종류 배지 · 굵은 주어 문장 · 시각 · 커버). 종류 배지: 선발(`STAGE_QUESTION` · `SELECTION_RESULT`), 새 모집(`NEW_RECRUITMENT` · `RECRUITMENT_OPENED`), 마감, 행사(`EVENT_REMINDER` · `TIMETABLE_MORNING` · 회차 취소 `OCCURRENCE_CANCELLED` · 쉬는 날 `OCCURRENCE_SKIPPED`, 일정 아이콘이라 같이 둔다), 명함(`CARD_EXCHANGED` · `CARD_EXCHANGE_REQUEST`), 모르는 종류는 배지 없이. 행 전체가 버튼이고 누르면 읽음(`PATCH /v1/notifications/{id}`)과 함께 연다: `CARD_EXCHANGED`는 `data.receivedCardId`가 있으면 받은 명함 `/contacts/{id}`, 없으면 가입하지 않은 사람(`data.guest`)이거나 핸들이 없으면 내 QR `/qr`, 아니면 상대 프로필 `/users/{핸들}`. 과제(`ASSIGNMENT_POSTED` · `ASSIGNMENT_DUE`, 배지는 새 모집 · 마감)는 활동 상세에서 그 과제(`?assignment={data.assignmentId}`), 그 밖은(`SELECTION_RESULT` · `RECRUITMENT_OPENED` · 회차 취소 · 쉬는 날(일정 카드의 "바뀐 일정"에 보인다) · 모르는 종류) `activityId`의 활동 상세, 동아리 등록 요청의 결과(`CLUB_REQUEST_RESULT`, #269)는 승인이면 그 동아리 조직 화면, 거절이면 설정 › 소속. 선발 결과 묻기(`STAGE_QUESTION`, #270)는 안 읽은 동안 행 아래에 "통과" · "탈락"(탈락 선택지가 있을 때) · "아직 몰라요": 통과 · 탈락은 활동 상세 "내 기록"과 같은 `PUT /v1/stage-records/{data.scheduleId}`, 셋 모두 읽음. 둘 다 없으면 누르지 않는다. 안 읽은 것이 있으면 머리에 "모두 읽음"(`PATCH /v1/notifications/me`). 비면 작은 종 원과 "아직 알림이 없어요"(㉗-g2)
- 줄은 디자인 시스템 `ListRow`입니다(청록 아이콘 · 이름 · 오른쪽 값 · 꺾쇠). 시트를 여는 줄(핸들 · 연결하기 · 프로필 만들기 · 지원팀 문의하기 · 로그아웃)은 `onClick`이고, 다른 화면으로 가는 줄(사진 · 이름 카드 · 계정 설정 · 알림 · 화면 모드)은 `asChild`로 링크 요소(Next `Link`)를 받습니다(디자인 시스템 8ab9c99부터, 디자인 시스템 README "ListRow 링크 줄").
- 로그아웃은 확인 대화상자(`ConfirmDialog`, 되돌릴 수 있어 기본 색)로 한 번 묻고, 확인하면 홈으로 옮긴 뒤 설정 화면이 사라질 때 로그아웃합니다. 먼저 로그아웃하면 이 화면의 로그인 막기가 로그인 시트를 띄우기 때문입니다. 서버의 refresh token을 무효로 하는 것은 이 브라우저의 것뿐이라 다른 기기는 그대로입니다.
- 계정 삭제(탈퇴, 시안 ㉗-c 맨 아래 빨강 줄. 로그아웃 줄처럼 가운데)는 확인 대화상자(`destructive-fill`)로 한 번 묻고 되돌릴 수 없다는 것(로그인 연결이 모두 끊기고 프로필 · 프로젝트는 바로 보이지 않으며 30일 뒤 지워진다, 2026-11-10 사용자 결정 #75)과, 탈퇴해도 지금 핸들은 2년 동안 다시 쓸 수 없다는 것(서버가 지운 프로필 행으로 쥐고 있다, #48)을 알립니다. 지우면(`DELETE /v1/users/me` 204) 로그아웃과 같이 홈으로 옮긴 뒤 이 화면이 사라질 때 로그아웃하고, 실패하면 대화상자에 안내합니다. 서버가 그 계정의 refresh token을 모두 지우므로 다른 기기도 다음 refresh에서 로그아웃됩니다. 탈퇴한 뒤 같은 외부 계정으로 로그인하면 새 계정입니다(복구 화면은 없다).
- 버전은 서버 컴포넌트(`src/app/settings/page.tsx`)가 빌드할 때 `package.json`의 `version`을 읽어 넘깁니다(화면 코드에 `package.json`을 싣지 않으려는 것). 뒤에 배포 커밋을 `0.1.0 (abc1234)`처럼 붙이는데, Vercel이 빌드할 때 주는 `VERCEL_GIT_COMMIT_SHA`의 앞 7자리이고 없으면(로컬 빌드) 버전만 보입니다.
- 불러오는 동안 사진 · 이름 카드, 핸들 줄, 연결된 로그인 세 줄을 스켈레톤으로 그리고 `LoadingRegion`이 "불러오는 중"을 알립니다.

### 확인 대화상자

한 번 더 묻는 곳은 브라우저 `confirm` 대신 `shared/ui`의 `ConfirmDialog`입니다. 화면 폭과 관계없이 가운데 작은 대화상자(디자인 시스템 `Dialog`, 폭 320)로 뜨고 제목 · 안내 · 실패 안내 아래에 "취소"(`outline`)와 확인 버튼이 한 줄에 나란히 있습니다(2026-11-10 사용자 결정 "다이얼로그로 띄우는게 더 좋을 것 같은데"). 한 줄에 안 들어가면 확인이 위, 취소가 아래로 접힙니다. 그만두기는 "취소" · Esc · 바깥 누르기이고 X 닫기는 없습니다. 열릴 때 첫 초점은 "취소"이고, 닫히면 초점은 시트와 같은 규칙(`useOpenerFocus`)으로 연 요소에 돌아갑니다. 역할은 `alertdialog`입니다(WAI-ARIA 알림 대화상자 패턴: "Examples include action confirmation prompts and error message confirmations"). 버튼 하나로 알리기만 하는 `NoticeDialog`(디스코드 끊기 알림)도 같은 상자입니다. 확인 버튼 색은 쓰는 쪽이 `variant`로 꼭 정합니다. 빨강 글자(`destructive`)는 대화상자에서 쓰지 않고 빨강 채움으로 통일합니다(2026-11-10 사용자 결정 "지우기는 텍스트버튼 말고 채운 버튼이 좋을 것 같아". 그 전 2026-11-09 #42의 세 가지 색 규칙을 바꾼다).

| 색 | 언제 | 지금 쓰는 곳 |
| --- | --- | --- |
| `destructive-fill`(빨강 채움) | 지우기 · 끊기 · 해제, 입력을 버리는 확인 | 차단하기, 프로젝트 지우기, 계정 삭제(탈퇴), 연락처 · SNS · 링크 지우기, 연결 끊기, 로그인 수단 해제, 저장하지 않고 닫기 · 저장하지 않고 연결, 문의 시트의 보내지 않고 닫기 |
| `default` | 되돌릴 수 있는 동작 | 로그아웃 |

### 연결된 로그인

서버 [로그인 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/auth.md) "내 계정"을 씁니다(`entities/identity`). 로그인 시트와 같은 순서(애플 · 구글 · 디스코드)로 줄을 그립니다.

- 연결한 제공자: 체크 · 이메일(없으면 이름) · 연결됨 · 해제. 하나만 연결돼 있으면 해제를 두지 않습니다. 해제는 확인 대화상자로 묻고, 다른 탭에서 먼저 해제해 서버가 409 `LAST_SIGN_IN_METHOD`를 주면 대화상자에 "유일한 로그인 수단이라 해제할 수 없어요. 다른 로그인 수단을 먼저 연결해 주세요"(프로필 수정의 디스코드 끊기 알림과 같은 뜻), 이미 해제돼 404면 대화상자를 닫고 목록을 다시 불러옵니다. 디스코드를 해제하면 프로필 연락처의 디스코드도 사라져 내 프로필도 다시 불러옵니다.
- 연결하지 않은 제공자: 연결하기 줄. 클라이언트 id가 비었거나 서버가 꺼 둔(503) 디스코드는 숨깁니다.
- 애플 · 구글은 `features/auth`의 `LinkLoginSheet`(좁으면 바텀시트, 넓으면 대화상자)에 로그인 시트와 같은 그 회사 버튼(Apple JS · GIS)을 그리고, 받은 증표를 로그인과 같은 본문으로 `POST /v1/identities/{provider}`에 보냅니다. GIS `initialize`는 페이지에 하나라 로그인과 같은 설정 · nonce를 쓰고, 연결 버튼(`GoogleButton`의 `onCredential`)이 그려져 있는 동안만 받은 증표를 로그인 대신 연결로 넘깁니다(그때는 로그인한 상태라 One Tap이 뜨지 않는다). 안내: 409 `IDENTITY_ALREADY_LINKED`(다른 Dearby 계정에 연결됨) · `PROVIDER_ALREADY_LINKED`(같은 제공자의 다른 계정이 이미 연결됨), 503(지금은 연결할 수 없음), 401(확인하지 못함, 다시 시도).
- 디스코드는 프로필 수정의 연락처 연결과 같은 길(위 "외부 계정 연결")로 디스코드 화면을 다녀와 `/settings/account`로 돌아옵니다.
- 애플은 Return URL로 localhost를 받지 않아 로컬에서는 애플 연결을 끝까지 확인할 수 없습니다(위 "제공자 설정").

### 지원팀 문의

설정의 "지원팀 문의하기"는 메일 링크가 아니라 문의 시트(`features/inquiry`의 `InquiryModal`, 화면에 하나. 좁으면 바텀시트, 넓으면 대화상자)를 엽니다(#74, 서버 [문의 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/inquiry.md)). 답은 운영자가 문의에 적힌 이메일로 직접 보냅니다.

- 폼은 "답장 받을 이메일"과 "내용"(최대 2000자, 이메일 254자는 `maxLength`로 막고 글자 수 표시는 없다) 두 칸과 "보내기"입니다. 로그인했고 프로필에 이메일 연락처가 있으면 이메일을 미리 채우고(프로필이 늦게 와도 칸을 건드리기 전까지 따라 채운다) 내용 칸에서 시작합니다. 서버는 로그인 계정의 이메일을 알아서 채우지 않습니다.
- 미리 검사는 빈 칸(보내기를 누를 수 없다)과 이메일 모양뿐이고, 나머지는 서버의 400 안내 문장을 그대로 보입니다. 429(`INQUIRY_RATE_LIMITED`)는 "지금은 문의를 받지 못해요. 잠시 뒤 다시 시도해 주세요", 그 밖의 실패는 "문의를 보내지 못했어요. 다시 시도해 주세요"입니다. 실패해도 입력은 남습니다.
- 보내는 동안 보내기를 누를 수 없고 시트도 닫히지 않습니다. 성공하면 시트를 닫고 토스트 "문의를 보냈어요. 이메일로 답변드릴게요".
- 입력이 있는 채 닫으려 하면(넓은 화면의 X · Esc · 바깥 누르기) 프로젝트 시트와 같이 확인 대화상자("보내지 않고 닫기")로 한 번 묻습니다. 로그인한 사용자가 미리 채운 이메일만 있을 때는 묻지 않습니다.
- 로그인하면 `Authorization`이 붙어 서버가 보낸 사용자를 함께 저장하고, 아니면 헤더 없이 비로그인으로 보냅니다(`authorizedFetch`). `/v1/*`은 `next.config.ts` rewrites가 서버로 넘기므로 새 라우트 핸들러도, `SIGNED_IN_ONLY` 추가도 없습니다.
- 비로그인 진입점: 로그인 시트 아래의 글자 버튼 "로그인이 안 되나요? 문의하기"(로그인이 안 되는 사람이 닿는 유일한 길). 누르면 로그인 시트를 닫고 같은 문의 시트를 엽니다. `features/auth`는 `features/inquiry`를 부를 수 없어 `LoginModal`이 `onInquiry`를 받고 `widgets/app-shell`이 `openInquiry`를 이어 줍니다. 넘어가는 동안 로그인 시트는 닫히며 초점을 가져가지 않아(첫 입력 칸이 초점을 쥔다), 두 시트의 닫힘 · 열림이 겹쳐 합쳐서 0.3초 안입니다. 문의 시트를 닫으면 로그인 시트를 연 버튼(없어졌으면 화면 머리 로그인 버튼)으로 초점이 돌아갑니다.

## 약관 · 방침 · 라이선스

설정 바닥 줄(시안 ㉗-h)이 링크하는 문서 세 개입니다(#40). 모두 로그인 없이 열리고, 웹 셸 안에서 탭 막대에 고른 탭 없이 그립니다. 조항 문서는 `shared/ui`의 `LegalDocument`(시행일 줄, 서문, 목차, 절)로 그리고 절 안은 디자인 시스템 `Text`(문단)와 `DocumentList` · `DocumentFields`(이름 · 값 묶음)로 씁니다.

| 주소 | 화면 | 내용의 근거 |
| --- | --- | --- |
| `/terms` | 이용약관 | 서버 문서(auth · profile · organization · project · participation · report · inquiry)의 계정 · 핸들 · 공개 범위 · 연락처 인증 · 불러오기 · 신고 · 문의 · 탈퇴 동작 |
| `/privacy` | 개인정보 처리방침 | 개인정보 보호법 제30조 제1항 · 시행령 제31조 제1항 · 제28조의8 제2항과 개인정보보호위원회 「개인정보 처리방침 작성지침」(2026. 4.)의 기재 사항 순서. 항목은 서버 마이그레이션, 쿠키 · 외부 스크립트 · API 중계는 이 웹 코드 |
| `/licenses` | 오픈소스 라이선스 | 빌드 때 `package-lock.json`과 `node_modules`에서 읽는다(아래) |

- 빈칸은 모두 채웠습니다(시행일 2026년 11월 11일). 법률 검토 전 문안입니다.
- 서버 동작이 바뀌면 두 문서도 함께 고칩니다. 범위는 서버 main이 처리하는 것과 병합 대기 중인 서버 PR #166(이메일 · 휴대폰 인증)입니다. 웹 화면이 아직 없는 내 활동 · 새 직업 항목 · 연락처 인증도 서버가 처리하므로 넣습니다. 연락처 인증 문장은 시행 전에 서버 #166 병합과 웹 #160 배포가 먼저 나가야 맞습니다. 탈퇴와 보관 기간은 서버 `docs/api/auth.md`의 "탈퇴" · "보관과 파기"(복구 없음, dearby-server #71)를 따릅니다.
- 처리 위탁은 Vercel(웹) · Google LLC(Firebase Authentication, 이메일 · 휴대폰 인증, 2026-11-11 사용자 결정) · AWS(S3 서울, 올린 파일)이고, 국외 이전은 Vercel · Google입니다. AWS는 계약 상대가 Amazon Web Services Korea LLC이고 저장 위치가 서울 리전이라 국외 이전에 해당하지 않는 것으로 정했습니다(법률 검토 대기).
- 개인정보 처리방침에는 알림(FCM)이 없습니다. 2026-11-09 사용자 결정으로 뺀 예외입니다(웹 알림이 없다). 웹 알림을 낼 때 처리 목적 · 항목 · 보유 기간 · 위탁 · 국외 이전(Google LLC)을 넣는 방침 개정이 함께 필요합니다(작성지침 24번: 이전 판과 적용 기간 공개, 위탁 · 국외 이전 추가는 대조표로 안내). 넣을 문구는 커밋 0644660에 있습니다.
- 개인정보 처리방침 8번은 Vercel 함수가 서울(icn1)에서 실행된다고 적습니다. `vercel.json`의 `regions`(#50)를 바꾸면 8번도 고칩니다.
- 오픈소스 라이선스는 서버 컴포넌트가 프리렌더 때 읽습니다. 싣는 패키지는 lock에서 `dev` · `devOptional` · `optional`이 아닌 런타임 의존성 전부이고(브라우저 번들에 들어가지 않는 Next 빌드 도구도 실린다), 디자인 시스템(`@dearby`)은 뺍니다. 라이선스 본문은 각 패키지의 `LICENSE` · `LICENCE` · `COPYING` 파일이고, 본문이 같은 패키지끼리 묶습니다. 글꼴은 디자인 시스템의 `static/fonts/pretendard/LICENSE.txt`를 그대로 싣습니다.
- 이 페이지는 `dynamic = 'error'`라 요청 때 그리게 바뀌면 빌드가 실패합니다(배포된 함수에는 `node_modules`가 없다). 의존성을 바꾸면 다음 빌드에 저절로 반영됩니다.

## 앱 링크

웹 주소를 앱이 바로 열 수 있게 연결 파일 둘을 냅니다(iOS 유니버설 링크, Android 앱 링크). 값은 `src/app/.well-known/app-links.ts` 한 곳에 있고 모두 공개 값입니다.

| 주소 | 내용 | 라우트 |
| --- | --- | --- |
| `/.well-known/apple-app-site-association` | iOS 앱 `4V9FVN3VQF.io.wid.dearby`가 여는 경로(`applinks.details[].components`) | `src/app/.well-known/apple-app-site-association/route.ts` |
| `/.well-known/assetlinks.json` | Android 앱 `io.wid.dearby`와 서명 인증서의 SHA-256 지문 | `src/app/.well-known/assetlinks.json/route.ts` |

- 앱이 여는 경로: `/x` · `/x/`(명함 교환. 코드는 주소의 조각이라 경로 맞추기에 쓰이지 않는다), `/activities/*`, `/programs/*`, `/organizations/*`, `/users/*`, `/discover`, `/qr`(QR 탭), `/contacts` · `/contacts/*`(연락처 탭과 받은 명함), `/cards/*`(옛 명함 주소 `/cards/mine` · `/cards/received/{id}`와 명함 고치기, 앱은 QR 탭으로 연다), `/claim` · `/claim/`(게스트가 받아 둔 명함을 앱에서 이어받기), `/verify-affiliation`(소속 인증 메일의 링크, 앱이 없으면 웹 페이지가 인증을 마친다). 웹에만 있는 화면(로그인 콜백 `/auth/*`, `/open`, 설정, 약관 등)은 적지 않아 웹에서 열립니다. 앱이 깔려 있지 않으면 지금처럼 웹이 열립니다.
- 둘 다 라우트 핸들러가 빌드할 때 한 번 만들어 정적으로 냅니다(`force-static`). 확장자 없는 `apple-app-site-association`도 `Content-Type: application/json`이고 리다이렉트가 없습니다(끝에 `/`를 붙인 주소만 308).
- Android 지문은 `ANDROID_CERT_FINGERPRINTS` 배열에 한 줄씩 더합니다. 지금은 Debug 서명 하나이고, Release 서명과 Play 앱 서명 키의 지문은 Play Console에서 받아 더해야 스토어에서 받은 앱이 링크를 엽니다. 배열이 비면 파일을 내지 않습니다(404).
- 배포 뒤 확인:

```sh
curl -sI https://dearby.wid.io.kr/.well-known/apple-app-site-association   # 200, content-type: application/json, location 없음
curl -s  https://dearby.wid.io.kr/.well-known/apple-app-site-association
curl -sI https://dearby.wid.io.kr/.well-known/assetlinks.json              # 200, content-type: application/json
curl -s  https://app-site-association.cdn-apple.com/a/v1/dearby.wid.io.kr  # Apple이 받아 둔 사본(반영까지 시간이 걸린다)
```

## 공용 코어

웹 · iOS · Android가 같은 규칙과 같은 글자를 쓰게 [dearby-core](https://github.com/fixabley/dearby-core)(Rust → WebAssembly)가 정한 것을 부릅니다. 받는 법과 약속은 코어 저장소의 `docs/clients.md`에 있습니다.

- 묶음은 `vendor/dearby-core/`에 넣어 커밋합니다(127KB). 손으로 고치지 않고 코어 저장소에서 `scripts/vendor.sh web <이 저장소>`로 다시 만듭니다. 어느 코어 커밋인지는 `vendor/dearby-core/CORE_VERSION`에 남습니다. 이 저장소에는 Rust가 필요 없습니다.
- 연결: `tsconfig.json`의 `paths`에 `@dearby/core`(폴더를 가리킨다). Prettier(`.prettierignore`)와 Oxlint(`ignorePatterns`)는 `vendor/`를 보지 않습니다.
- 부르는 곳은 `src/shared/core` 하나입니다. 코어의 함수를 이름 공간으로 받아 감싸 부릅니다. `export { … } from '@dearby/core'`로 다시 내보내면 Next 16.4(Turbopack) 운영 빌드의 서버 컴포넌트 묶음이 준비되지 않은 WebAssembly를 불러 죽습니다(`/users/{핸들}`에서 확인). 코어 함수는 모듈 최상위가 아니라 함수 안(그릴 때)에서 부릅니다.
- 코어가 정하는 것: 목록 행의 일정 줄(`feedLine` · `discoverLine`: `entities/activity/lib/rows.ts`), 날짜 소제목(`dayHeading`: `entities/activity/ui/DayHeader.tsx`), 날짜 글자와 남은 시간(`dateText` · `countdownText`: `entities/activity/lib/moment.ts` · `date.ts`), 명함 교환 주소 만들기와 읽기(`exchangeUrl` · `exchangeCodeFromFragment`: `features/exchange-card/lib/url.ts`), 핸들 형식과 안내(`isHandleFormat` · `handleHint`: `entities/profile/lib/handle.ts`).
- 일정 줄은 코어가 준 `label`(굵게) · `value` · `remaining`(강조)을 받은 그대로 차례로 놓고, 화면 읽기에는 `spoken`을 넘깁니다(`entities/activity/ui/FeedRow.tsx`). 글자를 잘라 내거나 다시 만들지 않습니다.
- 시각: 코어의 `now`는 1970-01-01T00:00:00Z부터의 초입니다. 웹의 서울 벽시계 분(`nowMinute`)에서는 `coreSeconds(nowMin)`(= `nowMin * 60 - 9 * 3600`)로 바꿉니다.
- 크기: 코어를 부르는 화면의 첫 화면 자바스크립트가 gzip 약 43KB 늘어납니다(홈 336 → 379KB, 발견 305 → 347KB. 핸들 검사를 쓰는 프로필 쪽 화면과 `/x`도 같습니다).
- 코어가 준비되지 못해도(WebAssembly를 못 쓰는 브라우저: iOS 잠금 모드 등) 화면은 그려집니다. `src/shared/core`가 코어를 동적으로 불러와 실패를 삼키고, 일정 줄 · 날짜 · 남은 시간은 없는 것으로(그 줄을 그리지 않음), 교환 주소와 핸들 규칙은 짧은 대체 구현으로 넘어갑니다. 코어를 정적으로 불러오면 그런 브라우저에서 코어를 쓰는 화면 전체가 죽습니다.
- Edge 런타임(`proxy.ts`, `runtime = 'edge'`)에서는 부르지 않습니다.

## 디자인 시스템

`package.json`에 github 커밋으로 적습니다. `npm ci` 때 npm이 디자인 시스템 레포를 받아 devDependencies를 깔고 `prepare`로 `dist`를 빌드합니다. 자세한 받아 쓰는 법은 디자인 시스템 README의 "패키지로 받아 쓰기"에 있습니다.

- `src/app/globals.css`는 Tailwind 다음에 `@dearby/design-system/styles.css`(토큰 · Pretendard · 다크 · 기본 스타일)를 부르고, `@source`로 `node_modules/@dearby/design-system/dist`의 클래스 이름을 찾게 합니다.
- `allowScripts`: npm 11.19부터 git 의존성의 `prepare`도 허용 목록으로 확인해서 적어 둡니다. 커밋 없이 적었으니 버전을 올려도 고칠 필요가 없습니다.
- 글꼴은 Pretendard 다이나믹 서브셋(woff2 92개)이고 빌드하면 `.next/static/media`로 나갑니다. SIL OFL 1.1에 따라 라이선스 전문을 `public/licenses/Pretendard-LICENSE.txt`(주소 `/licenses/Pretendard-LICENSE.txt`)로 함께 냅니다. 디자인 시스템의 `static/fonts/pretendard/LICENSE.txt`를 그대로 복사한 파일입니다.

- 면(2026-11-17 사용자 결정, 시안 NT7 · 디자인 시스템 #124): 흰 바탕 + 구분선 목록 + 부드러운 그림자 + 유리입니다(같은 날의 "평평한 면" · "회색 바탕" · "옅은 카드 면 #f4f6f6"은 폐기). 웹이 면을 직접 만들 때 누르는 면은 `bg-control shadow-control`, 누르지 않는 면은 `bg-card shadow-card`, 떠 있는 층은 `bg-popover shadow-float`, 유리는 `bg-glass backdrop-blur-[18px]`(화면 머리는 `bg-background/82 backdrop-blur-[16px]`)를 씁니다. 줄 묶음 · 칩은 흰 바탕 + 테두리입니다. 다크는 그림자 대신 밝기(바탕 → 카드 → 조작 면)와 가는 테두리입니다. 눌림 · 포커스 링 · 44 대상은 디자인 시스템 부품이 갖고, 화면에서 직접 누르는 요소를 만들 때도 `pressable`과 `focus-visible` 링을 줍니다. 목록 행(`ActivityRow`)은 시안대로 끝 화살표가 없고 이동 줄(설정 등)은 chevron을 둡니다. 맞춤 대기열의 커버 위 칩은 흰 22% 유리(`bg-white/22 backdrop-blur-[12px]`)이고 진입 바탕은 뒤의 홈이 비치는 반투명 그라데이션입니다.
- 전환(2026-11-17 사용자 결정): 화면 이동 · 시트 · 대화상자 열고 닫기는 브라우저 View Transitions의 기본 전환(교차 페이드)을 씁니다. 직접 만든 긴 애니메이션은 만들지 않고, 동작 줄이기(`prefers-reduced-motion`)면 디자인 시스템 `styles.css`가 `::view-transition-*`를 끕니다.
  - 화면 이동: `src/app/template.tsx`의 `<ViewTransition enter="auto" exit="auto" default="none">`(React 19.3, Next 16 App Router는 설정 없이 동작, `node_modules/next/dist/docs/01-app/02-guides/view-transitions.md`). 이동은 Next가 Transition으로 돌려서 켜집니다. template은 이동마다 새로 그려져 layout이 아닌 자리에서 enter · exit이 켜집니다. 화면 머리와 탭 막대는 `view-transition-name`(`screen-header` · `tab-bar`, `AppShell`)을 붙여 이동 중에도 같은 자리에 있는 것으로 다룹니다.
  - 시트 · 대화상자: 디자인 시스템 `Sheet` · `Dialog`가 안에서 합니다(`open`을 평범한 state로 넘겨도 됨, 디자인 시스템 #121).
  - 지원하지 않는 브라우저는 전환 없이 바로 바뀝니다. 홈 상세 · 맞춤 대기열의 기존 전환(`globals.css`)은 홈 흐름 문서의 것을 그대로 둡니다.

### 버전 올리기

```sh
npm install github:fixabley/dearby-design-system#<커밋>
cmp node_modules/@dearby/design-system/static/fonts/pretendard/LICENSE.txt public/licenses/Pretendard-LICENSE.txt
cmp node_modules/@dearby/design-system/static/logo/symbol-icon-rounded.svg src/app/icon.svg
```

1. 디자인 시스템 `main`에서 쓸 커밋을 고릅니다.
2. 위 명령으로 package.json의 커밋과 package-lock.json을 함께 바꿉니다.
3. `cmp`가 다르다고 하면 라이선스 파일을 다시 복사합니다. 로고 쪽이 다르면 아래 "아이콘 파일"대로 다시 만듭니다.
4. `npm run lint` · `npm run typecheck` · `npm run build`를 돌리고 화면을 확인한 뒤 함께 커밋합니다.

### 아이콘 파일

파비콘 · 앱 아이콘은 심벌 S2 그대로이고(#81 사용자 결정, 16px 전용 단순판 없음) 디자인 시스템 패키지의 원본 SVG(`static/logo/`)에서 만듭니다. `src/app`의 파일은 Next 파일 관례로 `<head>`에 링크가 저절로 들어갑니다.

| 파일 | 주소 | 원본 |
| --- | --- | --- |
| `src/app/icon.svg` | `/icon.svg` | `symbol-icon-rounded.svg` 사본(둥근 사각) |
| `src/app/favicon.ico` | `/favicon.ico` | 같은 그림 32px PNG를 담은 ICO. SVG 파비콘을 읽지 못하는 브라우저와 `/favicon.ico`를 바로 찾는 도구용 |
| `src/app/apple-icon.png` | `/apple-icon.png` | `symbol-app-icon.svg` 180(모서리 없는 정사각, iOS가 모서리를 깎음) |
| `public/icons/icon-192.png` · `icon-512.png` | 매니페스트 | `symbol-icon-rounded.svg` 192 · 512 |
| `public/icons/icon-maskable-512.png` | 매니페스트(`maskable`) | `symbol-app-icon.svg` 512. 그림이 가운데 80% 원 안에 들어옵니다 |

- 매니페스트(`src/app/manifest.ts`, 주소 `/manifest.webmanifest`): 이름 Dearby, `theme_color` · `background_color`는 디자인 시스템 라이트 바탕 `--background`(`#ffffff`)입니다. 매니페스트는 색을 하나만 받아 다크 값은 없습니다. `display`는 정하지 않았습니다(브라우저 기본, 설치형 앱으로 열지 않음).
- 만드는 법: PNG는 macOS `sips`로 원본 SVG에서 바로 만듭니다(`sips -s format png -z 180 180 node_modules/@dearby/design-system/static/logo/symbol-app-icon.svg --out src/app/apple-icon.png`, 다른 크기도 같은 식). `favicon.ico`는 32px PNG 앞에 ICO 머리 22바이트(1장, 32×32, PNG 그대로)를 붙인 파일입니다.
