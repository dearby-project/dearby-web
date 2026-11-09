# dearby-web

Dearby 웹입니다. Next.js(App Router) 위에서 [디자인 시스템](https://github.com/fixabley/dearby-design-system) 부품을 쓰고, 화면 상태는 Zustand, 서버 데이터는 TanStack Query로 다룹니다.

## 실행

Node 22 이상이 필요합니다(CI는 22).

```sh
npm ci                        # 디자인 시스템도 이때 받아 빌드한다
cp .env.example .env.local    # API 주소를 바꿀 때만
npm run dev                   # http://localhost:3000
```

| 명령 | 하는 일 |
| --- | --- |
| `npm run dev` | 개발 서버 |
| `npm run build` · `npm start` | 운영 빌드와 실행 |
| `npm run lint` | ESLint(eslint-config-next, FSD 계층 방향) |
| `npm run format` | Prettier로 모양을 고쳐 쓴다 |
| `npm run format:check` | 모양만 확인한다(CI · 커밋 훅) |
| `npm run typecheck` | Next 경로 타입을 만든 뒤 tsc 검사 |

- CI(`.github/workflows/ci.yml`)는 PR과 main 푸시에서 이 레포 전용 자체 호스트 러너로 npm ci, format:check, lint, typecheck, build를 돌립니다.

## 린트 · 포맷

- 모양은 Prettier가 맡습니다(`.prettierrc`): 한 줄 80자, 들여쓰기 2칸, 세미콜론, 작은따옴표(JSX 속성은 큰따옴표), 끝 쉼표 모두. 디자인 시스템과 같은 설정입니다. 코드 파일(js · jsx · mjs · cjs · ts · tsx · css)에만 쓰고, 문서(md · mdx) · 설정 파일(json · yaml) · html · 빌드 결과물 · 받아 온 파일(`public/`)은 건드리지 않습니다(`.prettierignore`). 판마다 모양이 달라질 수 있어 Prettier 버전은 고정합니다.
- ESLint는 코드 문제만 봅니다(`eslint.config.mjs`): eslint-config-next(core-web-vitals · typescript)와 FSD 계층 방향. Prettier와 겹치는 규칙은 `eslint-config-prettier`로 끕니다. `npm run lint -- --fix`로 고칠 수 있는 것은 고칩니다.
- 저장할 때: 편집기의 Prettier와 ESLint 연동을 켭니다. IntelliJ는 Settings › Languages & Frameworks › JavaScript › Prettier에서 `Automatic Prettier configuration`, `Run on 'Reformat Code' action`, `Run on save`를 켜고, Code Quality Tools › ESLint에서 자동 구성과 `Run eslint --fix on save`를 켭니다.
- 커밋할 때: `npm ci`(또는 `npm install`)를 하면 `prepare`가 커밋 전 검사 훅(`.githooks/pre-commit`)을 켭니다. 커밋할 때 전체 포맷 확인과 lint, typecheck를 돌리고, 하나라도 실패하면 커밋이 막힙니다. 포맷이 틀리면 `npm run format`으로 고칩니다.
- 모양만 바꾼 커밋은 `.git-blame-ignore-revs`에 적습니다. GitHub의 blame은 이 파일을 스스로 읽고, 로컬에서는 `git config blame.ignoreRevsFile .git-blame-ignore-revs`를 한 번 잡습니다.

## 환경 변수

`.env.local`에 적습니다. 이 파일은 커밋하지 않고(`.env.example`만 커밋), 비밀값은 레포에 두지 않습니다.

| 이름 | 기본값 | 설명 |
| --- | --- | --- |
| `API_ORIGIN` | `http://localhost:8080` | API 서버 주소(`/v1` 앞까지) |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | 없음 | 구글 웹 OAuth 클라이언트 id(공개 값). 비우면 구글 버튼과 One Tap을 쓰지 않는다 |
| `NEXT_PUBLIC_APPLE_SERVICES_ID` | 없음 | 애플 Services ID(공개 값, Apple JS의 clientId). 비우면 애플 버튼을 숨긴다 |
| `NEXT_PUBLIC_DISCORD_CLIENT_ID` | 없음 | 디스코드 앱 Client ID(공개 값). 비우면 디스코드 버튼을 숨긴다 |
| `NEXT_PUBLIC_GITHUB_CLIENT_ID` | 없음 | GitHub OAuth 앱 Client ID(공개 값). 프로필 수정의 GitHub 연결에 쓰고, 비우면 연결 버튼을 숨긴다(아래 "외부 계정 연결") |

- 브라우저는 같은 주소의 `/v1/*`를 부르고 Next가 `API_ORIGIN`으로 넘깁니다(`next.config.ts`의 rewrites). 브라우저가 보기에는 같은 출처라 CORS가 필요 없습니다.
- rewrites는 `next dev`·`next build`를 시작할 때 값을 읽어 빌드 결과에 넣습니다. 운영에서는 빌드할 때 `API_ORIGIN`을 줘야 하며, `next start` 때 바꾸면 반영되지 않습니다. 로그인 라우트 핸들러(`src/app/api/auth`)는 같은 `API_ORIGIN`을 실행할 때 읽습니다.
- `NEXT_PUBLIC_` 값도 빌드할 때 화면 코드에 들어갑니다. 비밀 값(디스코드 · GitHub Client Secret, 애플 키)은 웹에 두지 않고 서버에만 둡니다.

## 구조(FSD)

```
src/
  app/        Next 경로만(레이아웃 · 페이지 · 공급자). 화면은 views에서 가져온다
  views/      화면. FSD의 pages 계층이며 Next의 pages와 겹치지 않게 views라 부른다
  widgets/    여러 화면이 쓰는 큰 덩어리(app-shell: 화면 머리·가운데 한 열·떠 있는 탭 막대)
  features/   사용자 행동(theme-mode: 화면 모드 고르기, auth: 로그인 시트와 제공자 흐름,
              create-profile: 프로필 만들기, edit-profile: 프로필 수정과 핸들 바꾸기 · GitHub 연결)
  entities/   업무 개체(session: 로그인 상태와 refresh·로그인·로그아웃·토큰 붙인 API 호출,
              profile: 프로필 API·핸들 규칙·링크 주소·프로필 머리, project: 내 프로젝트와 행)
  shared/     공용(api: fetch 감싼 함수·API 주소·오류 문장, lib: 미디어 쿼리·PKCE 값,
              ui: 제공자 로고·반응형 시트·불러오기 오류)
```

- 계층은 아래로만 참조합니다: shared < entities < features < widgets < views < app. 위 계층을 `@/`로 부르면 ESLint가 막습니다. 같은 계층은 막지 않으며, 지금은 `entities/profile` · `entities/project`가 토큰 붙인 호출을 위해 `entities/session`을 부릅니다.
- 조각마다 `index.ts`로 바깥에 쓸 것만 내보냅니다.
- 부품 · 토큰 · 글꼴 · 다크 모드는 디자인 시스템 것을 그대로 씁니다. 웹에는 shadcn 부품(components.json)을 따로 두지 않습니다.
- 디자인 시스템 컴포넌트는 서버 컴포넌트에서도 그릴 수 있지만, `TopBar.Title`처럼 점으로 꺼내는 부품은 `'use client'` 파일에서 조립합니다.
- 웹 셸(`widgets/app-shell`, 2026-11-09 결정 #21): 사이드바 없이 모든 폭에서 화면 머리(`TopBar`)와 내용을 가운데 한 열(최대 680, 안쪽 좌우 24)로 두고, 탭 막대(디자인 시스템 `TabBar`)는 아래 가운데에 떠 있습니다. 막대는 시안 `.tabs` 값(아래 24 · 좌우 18 · 높이 64)이고 넓은 화면에서는 440까지만 넓힙니다(디자인 시스템 `FloatingBar` 폭). 스크롤은 페이지(문서) 전체가 하고(#27) 화면 머리는 위에 붙어 있습니다(sticky, 시안 상단 바의 배경: 라이트는 흰 .82 · blur 16, 다크는 흐림 없이 바탕색이 78%부터 투명해지는 그러데이션(#34)). 내용은 머리와 막대 뒤로 지나가고, 마지막 줄이 가리지 않게 아래 여백 120(시안 `.home`)을 둡니다. 초점 이동 · `scrollIntoView`로 올라온 요소가 머리 아래에 숨지 않게 `html`에 `scroll-padding-top: 76px`(`globals.css`)를 둡니다. 막대 아래 위치는 24와 iOS 아래 안전 영역 중 큰 값이고(`max(24px, env(safe-area-inset-bottom))`, `viewport-fit=cover`), 내용 아래 여백은 늘 막대 위로 32를 더 둡니다(#27). 페이지는 스크롤 · 폭 래퍼 없이 내용만 넘깁니다. 화면 머리 왼쪽은 화면 제목이고 홈만 글자 로고(디자인 시스템 `Wordmark`)입니다(#27). 오른쪽 끝에 다크 모드 토글, 그 왼쪽에 로그인, 화면 액션(수정 · 완료)은 구분선 왼쪽입니다.
- 메뉴 주소: 홈 `/`, 명함 `/cards/mine`, 내 프로필 `/profile`(웹 시안 "주소 규칙"). 발견은 아직 화면이 없어 눌러도 그대로입니다. 메뉴 밖 주소는 프로필 수정 `/profile/edit`, 다른 사람 프로필 `/users/{핸들}`입니다(아래 "프로필").

## 상태와 데이터

- 화면 상태는 Zustand입니다.
- 다크 모드(`features/theme-mode`): 처음에는 언제나 시스템 설정(`prefers-color-scheme`)을 따르고, 화면 머리의 토글을 누르면 지금 보이는 것의 반대로 바뀝니다. 누른 값은 메모리에만 둬서 같은 탭에서 페이지를 옮기는 동안만 남고, 새로 고치거나 다시 들어오면 다시 시스템을 따릅니다. 누르지 않은 동안에는 시스템 설정이 바뀌면 바로 따라갑니다. 문서 루트의 `.dk` 하나로 그리고, 첫 그림 전에 `<head>`의 짧은 스크립트가 시스템이 다크면 `.dk`를 붙여 깜빡임이 없습니다. 토글은 이름 "다크 모드"와 `aria-pressed`(다크일 때 true)로 상태를 알리고, 무엇으로 바뀌는지는 툴팁으로 보입니다.
- 서버 데이터는 TanStack Query입니다. `src/app/providers.tsx`의 `QueryClientProvider`가 앱을 감쌉니다.
- API는 `shared/api`의 `apiFetch`로 부릅니다. 브라우저 전용이고, 실패하면 status, 서버가 준 안내 문장(detail), 경우를 나누는 `code`를 담은 `ApiError`를 던집니다. 화면에 보일 문장은 `errorMessage`(detail이 있으면 그것)로 고릅니다.
- 로그인해야 하는 API는 `entities/session`의 `authorizedFetch`로 부릅니다. access token을 Bearer로 붙이고, 401이면 refresh한 뒤 한 번만 다시 보냅니다(access token은 1분). 함께 401을 받은 요청들은 먼저 refresh한 요청의 새 토큰을 씁니다.
- 쿼리는 4xx(404 `PROFILE_NOT_FOUND` 등)면 다시 시도하지 않고, 연결 실패 · 5xx만 두 번 더 해 봅니다(`providers.tsx`).
- 서버(서버 컴포넌트 · 라우트 핸들러)에서는 상대 주소를 쓸 수 없어 `shared/api`의 `API_ORIGIN`으로 절대 주소를 만들어 `fetch`합니다.

## 로그인

애플 · 구글 · 디스코드 세 가지입니다(서버 [로그인 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/auth.md)). 로그인 시트는 화면에 하나(`LoginModal`)이고, 좁은 화면(768 미만)은 아래에서 올라오는 바텀시트, 넓은 화면은 가운데 대화상자입니다(디자인 시스템 `Sheet` · `Dialog`, 핸들 바꾸기 시트와 함께 `shared/ui`의 `AdaptiveSheetContent`). 버튼 순서 · 문구 · 크기는 `features/auth/ui/LoginOptions.tsx` 한곳에서 정합니다.

- 화면 머리의 `로그인` 버튼이 시트를 엽니다.
- 로그인해야 하는 화면(명함 · 내 프로필 · 프로필 수정, `features/auth/config.ts`의 `SIGNED_IN_ONLY`. 주소가 글자 그대로 같아야 막으니 새 화면은 여기에 더한다): 로그인하지 않았으면 탭 막대에서 눌러도 이동하지 않고 시트를 엽니다. 로그인하면 그 화면으로 이어 가고, 닫으면 지금 화면에 남습니다. 주소로 바로 열면 내용 대신 로그인 버튼만 두고 그 위에 시트를 띄웁니다. 로그인했는지는 `entities/session`의 상태 하나로 판단합니다.
- 시트를 닫으면 연 버튼으로, 그 버튼이 없어졌으면(로그인하면 로그아웃 버튼으로 바뀐다) 화면 머리 버튼으로 포커스를 돌립니다.

| 제공자 | 흐름 | 웹 주소 |
| --- | --- | --- |
| 애플 | Sign in with Apple JS 팝업. 시트를 열 때마다 `POST /v1/auth/apple/nonce`로 nonce를 받아 `AppleID.auth.init`에 그대로 넣고, 받은 identity token · code와 첫 허락 때의 이름을 `{idToken, nonce, code, displayName}`으로 보낸다. 버튼은 Apple JS가 그린다 | 없음 |
| 구글 | Google Identity Services 버튼(팝업)과 One Tap(아래 "구글 One Tap"). `POST /v1/auth/google/nonce`로 받은 nonce로 GIS를 설정하고, 받은 ID 토큰을 `{idToken, nonce}`로 보낸다. 버튼은 GIS가 그린다 | 없음 |
| 디스코드 | PKCE. 웹이 verifier · state를 만들어 디스코드 인가 화면으로 보내고, 돌아오면 state를 확인한 뒤 `{code, codeVerifier, redirectUri}` | `/auth/discord/callback` |

- 애플 · 구글 버튼은 각 회사 스크립트가 그려서 브랜드 규칙(로고 · 글자 비율 · 문구)을 지킵니다. 셋 모두 높이 40 캡슐 · 같은 폭이고, 다크에서는 애플 흰 버튼 · 구글 `filled_black`으로 다시 그립니다. 디스코드 버튼은 디스코드 로고(바꾸지 않음)와 Blurple(#5865F2)로 직접 그립니다.
- 애플 웹 방식(`apple-web`, 서버 콜백으로 돌아오는 흐름)은 Android 앱용이라 웹은 쓰지 않습니다.
- 디스코드는 떠나기 전에 verifier · state와 돌아갈 화면을 `sessionStorage`(그 탭에만 남는다)에 두고, 콜백 페이지가 한 번 꺼내 씁니다. 로그인하면 떠났던 화면(메뉴에서 열었으면 가려던 화면)으로 갑니다.
- 서버가 그 제공자를 꺼 두면(503 `PROVIDER_DISABLED`) 버튼을 숨깁니다. 클라이언트 id 환경 변수가 비어 있어도 숨깁니다.
- 로그인 응답의 `roles`에 `DELETED`가 있으면 탈퇴 계정 안내와 로그아웃만 보입니다. 복구 흐름은 서버의 탈퇴 보관 결정(dearby-server #22) 뒤에 붙입니다.

### 구글 One Tap

로그인하지 않았으면 홈(`/`)에서, 그리고 로그인 시트를 열 때 구글 One Tap(`google.accounts.id.prompt`)을 띄웁니다(`features/auth/model/google.ts`, `LoginModal`).

- GIS `initialize`는 페이지에 하나라(다시 부르면 마지막 설정만 남는다) 버튼과 One Tap이 같은 설정 · 콜백 · nonce를 씁니다. nonce(10분, 한 번만)는 증표를 받으면 바로, 9분이 지나도 버리고, 쓸 곳(홈 · 시트)이 있으면 새로 받아 다시 `initialize`합니다. 그러면 버튼은 다시 그리고 One Tap은 다시 띄웁니다.
- 받은 증표는 버튼이든 One Tap이든 같은 길로 로그인합니다. 로그인하면 시트를 닫고 가려던 화면으로 갑니다. 시트가 닫힌 홈에서 실패하거나 탈퇴 계정이면 시트를 열어 알립니다.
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
| `/api/auth/login/{google\|apple\|discord}` | 본문을 서버 `POST /v1/auth/{provider}`로 넘기고, 받은 refresh token은 쿠키에 넣은 뒤 `{accessToken, user}`만 돌려준다 |
| `/api/auth/refresh` | 쿠키의 refresh token으로 새 쌍을 받아 쿠키를 바꾼다. 서버가 401이면 쿠키를 지우고, 서버 오류 · 연결 실패면 쿠키를 남긴다 |
| `/api/auth/logout` | 서버의 refresh token을 무효로 하고 쿠키를 지운다 |

- 쿠키 `dearby_refresh`: httpOnly, SameSite=Lax, Path=`/api/auth`(이 경로에만 실린다), 90일(서버 refresh token 수명), 운영 빌드에서 Secure. 자바스크립트는 refresh token을 보지 못합니다.
- access token(1분)은 메모리(Zustand, `entities/session`)에만 둡니다. 새로고침하면 사라지고, 처음 열 때 `/api/auth/refresh`로 다시 받습니다.
- CSRF: 세 경로 모두 POST만 받고, `Origin`이 요청 받은 주소(`Host`, 프록시 뒤면 `X-Forwarded-Host`)와 다르면 403입니다.
- refresh token은 쓸 때마다 바뀝니다. 같은 브라우저의 탭들이 같은 쿠키로 동시에 refresh하면 늦은 쪽이 401을 받고 쿠키를 지우므로, refresh · 로그인 · 로그아웃은 Web Locks(`navigator.locks`)로 탭 사이에서도 하나씩 돕니다.

### 제공자 설정

실제 로그인에는 아래 등록과 값이 필요합니다. 키 값은 레포에 두지 않습니다. 로컬 주소의 포트는 실제로 띄운 웹 개발 서버의 포트와 같아야 합니다(`npm run dev`는 3000).

| 제공자 | 등록할 곳과 값 | 웹 환경 변수 | 서버 환경 변수 |
| --- | --- | --- | --- |
| 구글 | Google Cloud 콘솔 › API 및 서비스 › 사용자 인증 정보 › OAuth 클라이언트 ID(웹 애플리케이션) › 승인된 JavaScript 원본: `http://localhost`, `http://localhost:3000`, `https://<웹 도메인>`. 팝업 방식이라 리디렉션 URI는 쓰지 않는다 | `NEXT_PUBLIC_GOOGLE_CLIENT_ID` = 그 웹 클라이언트 id | `GOOGLE_CLIENT_IDS`에 같은 id(iOS · Android id와 쉼표로 함께) |
| 디스코드 | 개발자 포털 › 앱 › OAuth2 › Redirects: `http://localhost:3000/auth/discord/callback`, `https://<웹 도메인>/auth/discord/callback` | `NEXT_PUBLIC_DISCORD_CLIENT_ID` = Client ID | `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `DISCORD_REDIRECT_URIS`(위 Redirects와 글자 그대로 같은 값, 앱 scheme과 쉼표로 함께) |
| 애플 | Apple Developer › Identifiers › Services IDs › Sign in with Apple › Configure: Domains and Subdomains에 웹 도메인, Return URLs에 `https://<웹 도메인>/`(웹이 Apple JS에 넣는 redirectURI. https와 도메인만 되고 localhost · IP는 안 됨) | `NEXT_PUBLIC_APPLE_SERVICES_ID` = 그 Services ID | `APPLE_CLIENT_IDS`에 Services ID(웹에서 받은 identity token의 aud가 Services ID다. iOS 번들 ID와 쉼표로 함께), `APPLE_TEAM_ID` · `APPLE_KEY_ID` · `APPLE_PRIVATE_KEY_PATH`(.p8 키, 애플 토큰 보관 · 폐기용) |

- 애플은 Return URL로 localhost를 받지 않아 로컬에서 실제 애플 로그인을 끝까지 하려면 https 터널(도메인)이 필요합니다.
- 서버는 Services ID로 받은 code를 애플 토큰으로 바꿀 때 `redirect_uri`로 서버 콜백 주소(`APPLE_CALLBACK_URL`, Android 웹 방식용)를 보냅니다. 애플 문서는 처음 인가 요청에 보낸 `redirect_uri`와 같아야 한다고 해서, 웹 팝업에서 받은 code는 바꾸지 못할 수 있습니다. 그래도 로그인은 되지만 애플 refresh token이 저장되지 않아 연결 해제 · 계정 삭제 때 애플 토큰을 폐기하지 못합니다. 서버에서 웹 redirect URI로 바꾸는 길이 필요합니다.
- 구글 버튼이 출처를 확인할 수 있게 `Referrer-Policy`는 `strict-origin-when-cross-origin`(구글 권장, 브라우저 기본값)입니다.

## 프로필

서버 [프로필 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/profile.md) · [프로젝트 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/project.md)를 씁니다. 시안은 메인 시안 ㉗ 내 프로필입니다.

| 주소 | 화면 | API |
| --- | --- | --- |
| `/profile` | 내 프로필(㉗-a): 프로필 머리 아래 프로젝트 목록, 우상단 수정. 프로필이 없으면(404 `PROFILE_NOT_FOUND`) 처음 로그인 모달이 뜨고, 닫으면 다시 여는 버튼 | `GET /v1/profiles/me`, `GET /v1/projects/me`, `POST /v1/profiles`, `GET /v1/profiles/handle/{handle}` |
| `/profile/edit` | 프로필 수정(㉗-b): 핸들(누르면 바꾸기 시트 ㉗-c2) · 이름 · 직업 · 소개 · 연락처 · 소셜 링크 · 링크, 이름 · 핸들 밖의 항목마다 공개 스위치. 우상단 완료로 저장. GitHub 줄(연결 · 공개 · 끊기)과 디스코드 줄(연결 · 공개)은 따로 바로 저장 | `PATCH /v1/profiles/me`, `PATCH · DELETE /v1/social-links/github`, `PATCH /v1/contacts/discord` |
| `/auth/github/callback` | GitHub 인가 뒤 돌아오는 주소. 연결을 마치면 프로필 수정으로 돌아가고, 실패하면 안내와 돌아가기 | `POST /v1/social-links/github` |
| `/auth/discord/callback` | 디스코드 로그인과 연락처의 디스코드 연결이 함께 돌아오는 주소(아래 "외부 계정 연결") | `POST /v1/auth/discord`(로그인), `POST /v1/identities/discord`(연결) |
| `/users/{핸들}` | 다른 사람 프로필(㉗-i 교환 전): 주인이 공개로 켠 항목만. 비로그인도 본다 | `GET /v1/profiles/{handle}`(토큰 없이) |

- 프로필 머리(`entities/profile`의 `ProfileSummary`): 디자인 시스템 `ProfileHeader`의 사진(이름 첫 글자 원) · 이름 · 가입 부품을 쓰고, 3줄까지 자르는 소개와 링크 아이콘 줄(`SocialLinks`)만 직접 그립니다. GitHub · LinkedIn · Pinterest는 디자인 시스템의 서비스 로고(라이트 검정 · 다크 흰색으로 고정)로, Notion · Behance와 링크는 링크 아이콘으로 보이고, 말풍선은 이름입니다(Pinterest만 지침의 행동 유도 "Pinterest에서 보기"). 종류마다의 로고 · 말풍선은 `entities/profile/lib/link.ts` 한 곳에 있습니다.
- 연락처(이메일 · 전화 · Instagram · 디스코드)는 프로필 머리 아래 목록으로 보입니다(`ContactList`): 이메일은 메일 쓰기(`mailto:`), 전화는 걸기(`tel:`, 숫자와 `+`만 남긴다), Instagram은 새 탭의 프로필, 디스코드는 사용자 이름 복사(사용자 이름으로 여는 주소가 없다). 디자인 시스템에 이메일 · 전화 아이콘이 없고 Instagram · 디스코드 로고는 상표 지침을 확인하기 전이라 글자로 보입니다. 이메일 · 전화는 본인 확인을 하지 않으니 확인 표시를 붙이지 않습니다.
- 소셜 링크는 서버가 사용자 이름만 주고 주소는 웹이 붙입니다(`entities/profile/lib/link.ts`). 수정 화면은 입력 칸 앞에 주소 앞부분(`linkedin.com/in/`)을 보이고 사용자 이름만 받습니다. Notion만 페이지 주소를 받습니다. GitHub는 사용자 이름을 입력받지 않고 아래 "GitHub 연결"로 넣습니다.
- 고치기는 소셜 링크 · 링크 · 연락처를 통째로 바꾸므로 바꾸지 않은 항목도 지금 공개 여부와 함께 보냅니다. GitHub(소셜 링크)와 디스코드(연락처)는 연결해서 넣는 것이라 고치기에 넣지 않고 따로 부릅니다. 수정 화면의 소셜 링크 · 연락처 입력 줄은 `EntryRow` 하나로 그립니다. 링크 주소에 스킴이 없으면 `https://`를 붙여 보냅니다. 글자 수 · 줄 수는 서버가 보고 400의 안내 문장(detail)을 그대로 보입니다.
- 불러오는 동안은 항목 스켈레톤을 모아 그립니다: 내 프로필은 `ProfileSummarySkeleton`(디자인 시스템 `ProfileHeaderSkeleton` · `SocialLinksSkeleton`과 `ContactListSkeleton`)과 `ProjectRowSkeleton` 세 줄, 프로필 수정은 `EditProfileFormSkeleton`. 로그인 상태를 되찾는 동안에도 로그인 게이트가 내용을 그려 같은 스켈레톤이 보입니다. 영역마다 `shared/ui`의 `LoadingRegion`이 aria-busy와 화면에 안 보이는 role="status" 글자 하나로 "불러오는 중"을 알립니다(디자인 시스템 README "컴포넌트". status는 비운 채로 그린 뒤 채운다). `/users/{핸들}`은 서버에서 그려 넣지 않습니다.
- 처음 로그인 모달(`features/create-profile`의 `CreateProfileModal`, 앱 공급자에 하나): 프로필이 없으면 핸들 · 이름을 반응형 시트(좁으면 바텀시트, 넓으면 대화상자)로 받습니다. 로그인 직후(어느 로그인 수단이든 세션이 `signedOut` → `signedIn`)에는 로그인 시트가 닫힌 뒤(300ms, 시트 닫힘 150ms보다 길게) 열고, 프로필이 필요한 화면(내 프로필 · 프로필 수정 · 명함)에는 올 때마다 엽니다. 새로 고침으로 로그인 상태를 되찾은 것(`loading` → `signedIn`)은 로그인 직후가 아니라 이 화면들에서만 뜹니다. "나중에"나 닫기로 닫고, 만들면 닫고 있던 화면 그대로입니다. 로그아웃하거나 탈퇴 계정이면 닫습니다(탈퇴 안내는 로그인 시트). 프로필이 있는지는 로그인 직후와 그 화면들에서만 확인합니다.
- 핸들은 웹이 형식(영문 소문자 · 숫자 · 밑줄 · 마침표 3~20자)을 먼저 보고, 맞을 때만 입력이 0.3초 멈추면 사용 가능 확인을 부릅니다. 입력은 소문자로 바꿔 둡니다.
- `/users/{핸들}`은 서버 컴포넌트가 불러 링크 미리 보기용 제목(이름 (@핸들)) · 설명(공개된 직업 · 소개)을 넣습니다. 핸들 형식이 아니면 부르지 않고 404입니다. 핸들은 소문자로 저장되므로 대문자가 섞인 주소(`/users/Doyun`)는 소문자 주소로 영구 리다이렉트(308)합니다(소문자로 바꿔 핸들 형식일 때만). 없는 핸들도 상태 404로 나가게 `loading.tsx`를 두지 않습니다(스트리밍이 먼저 시작되면 200이 된다). 페이지에서 `notFound()`를 던지면 Next 16.4는 404 화면을 서버 HTML에 넣지 않고 하이드레이션 뒤 그립니다(상태 404 · `noindex`는 그대로).
- `/users/{핸들}`은 검색 엔진 수집에서 뺍니다(`<meta name="robots" content="noindex, nofollow">`). 공개로 켠 연락처가 검색에 남지 않게 하려는 것이고, 링크 미리 보기용 제목 · 설명 · og는 그대로 싣습니다(robots 메타는 검색 크롤러에 적용된다고 Google이 밝히고, Meta · 카카오 스크랩 문서는 robots 메타를 다루지 않는다). 링크는 거의 사용자가 넣은 주소라 nofollow도 붙입니다. 없는 핸들 · 오류 화면은 Next가 `noindex`를 넣습니다. robots.txt로 `/users`를 막으면 크롤러가 noindex를 읽지 못하므로 막지 않습니다.

### 외부 계정 연결(GitHub · 디스코드)

프로필 수정은 GitHub(소셜 링크, 서버 [GitHub 연결](https://github.com/fixabley/dearby-server/blob/main/docs/api/profile.md#github-연결))와 디스코드(연락처, 서버 프로필 API "연락처" · 로그인 API "연결")를 PKCE로 연결합니다. 디스코드 로그인과 같은 짜임이고, 인가 주소 · 쿼리 · 콜백 · API · 409 안내만 제공자마다 두고 나머지는 `features/edit-profile/model/connect.ts` 한 곳에서 합니다. 연결 버튼은 `ConnectButton` 하나입니다.

- 연결 버튼: verifier · state를 만들어 `sessionStorage`(그 탭에만 남는다)에 두고 그 서비스의 인가 화면으로 보냅니다. GitHub는 scope 없이, 로그인돼 있어도 연결할 계정을 고르도록 `prompt=select_account`를 붙입니다. 디스코드는 로그인과 같은 Client ID · scope(`openid identify email`)입니다. 돌아오면 콜백 페이지가 state(디스코드는 `iss`도)를 확인하고, 로그인 상태가 되찾아지기를 기다린 뒤 `{code, codeVerifier, redirectUri}`를 보냅니다.
- 디스코드는 새 redirect URI를 포털 · 서버에 따로 등록하지 않으려고 로그인과 같은 `/auth/discord/callback`으로 돌아옵니다. 콜백 화면은 돌아온 state가 이 탭의 연결 요청과 같을 때만 연결(`POST /v1/identities/discord`)로 처리하고 프로필 수정으로 돌아가며, 아니면 지금처럼 로그인합니다.
- 디스코드 연락처는 입력하지 않고 연결한 계정의 사용자 이름을 보입니다. 연결이 없거나 사용자 이름을 아직 받지 못한 계정이면 연결 버튼이고, 같은 계정을 다시 연결하면 이름이 채워집니다. 끊기는 로그인 수단 해제라 수정 화면에 두지 않습니다.
- 떠나면 저장하지 않은 입력이 사라지므로, 완료로 보낼 본문이 처음과 다를 때만 연결 전에 앱 시트(좁으면 바텀시트, 넓으면 대화상자)로 "저장하지 않은 내용이 사라져요"를 묻습니다. 브라우저 `confirm`은 쓰지 않습니다. 고친 게 없으면 바로 떠납니다.
- 새로 연결한 GitHub · 디스코드는 비공개로 시작합니다. 공개 스위치와 GitHub 끊기(`DELETE`)는 완료와 따로 바로 저장됩니다. 끊어도 GitHub 쪽 앱 승인은 남습니다(서버 문서 "GitHub 연결").
- 실패 안내: 취소(`access_denied`), state가 다름, 409(GitHub `SOCIAL_LINK_ALREADY_CONNECTED` 다른 GitHub 계정이 연결됨, 디스코드 `IDENTITY_ALREADY_LINKED` 다른 Dearby 계정에 연결된 디스코드 · `PROVIDER_ALREADY_LINKED` 다른 디스코드 계정이 연결됨), 401(code 만료 등, 처음부터 다시), 400 · 502는 서버 안내 그대로. 503 `PROVIDER_DISABLED`면 그 탭에서 그 서비스의 연결 버튼을 숨깁니다. `NEXT_PUBLIC_GITHUB_CLIENT_ID` · `NEXT_PUBLIC_DISCORD_CLIENT_ID`가 비어 있어도 숨깁니다.
- 콜백 주소는 서버 `GITHUB_REDIRECT_URIS`와 GitHub OAuth 앱의 Authorization callback URL에 글자 그대로 있어야 합니다: 운영 `https://dearby.wid.io.kr/auth/github/callback`, 로컬 `http://localhost:3000/auth/github/callback`. 디스코드는 로그인의 redirect URI(위 "제공자 설정")를 그대로 씁니다. 그 밖의 주소(미리 보기 배포 등)에서는 연결할 수 없습니다.

## 약관 · 방침 · 라이선스

설정 바닥 줄(시안 ㉗-h)이 링크하는 문서 세 개입니다(#40). 모두 로그인 없이 열리고, 웹 셸 안에서 탭 막대에 고른 탭 없이 그립니다. 조항 문서는 `shared/ui`의 `LegalDocument`(시행일 줄, 서문, 목차, 절)로 그리고 절 안은 디자인 시스템 `Text`(문단)와 `DocumentList` · `DocumentFields`(이름 · 값 묶음)로 씁니다.

| 주소 | 화면 | 내용의 근거 |
| --- | --- | --- |
| `/terms` | 이용약관 | 서버 문서(auth · profile · project · report)의 계정 · 핸들 · 공개 범위 · 신고 · 탈퇴 동작 |
| `/privacy` | 개인정보 처리방침 | 개인정보 보호법 제30조 제1항 · 시행령 제31조 제1항 · 제28조의8 제2항과 개인정보보호위원회 「개인정보 처리방침 작성지침」(2026. 4.)의 기재 사항 순서. 항목은 서버 마이그레이션, 쿠키 · 외부 스크립트 · API 중계는 이 웹 코드 |
| `/licenses` | 오픈소스 라이선스 | 빌드 때 `package-lock.json`과 `node_modules`에서 읽는다(아래) |

- 운영자 · 보호책임자 이름, 시행일처럼 운영자만 아는 값은 화면에 `[확인 필요: …]`로 보입니다. `grep -rn '확인 필요' src/views`로 모두 찾습니다. 법률 검토 전 문안입니다.
- 서버 동작이 바뀌면 두 문서도 함께 고칩니다. 탈퇴 · 복구와 보관 기간은 서버 `docs/api/auth.md`의 "탈퇴와 복구" · "보관과 파기"(dearby-server #22)를 따릅니다. 개인정보 처리방침의 알림(FCM) 항목은 웹 알림이 나가는 시점에 맞춥니다.
- 오픈소스 라이선스는 서버 컴포넌트가 프리렌더 때 읽습니다. 싣는 패키지는 lock에서 `dev` · `devOptional` · `optional`이 아닌 런타임 의존성 전부이고(브라우저 번들에 들어가지 않는 Next 빌드 도구도 실린다), 디자인 시스템(`@dearby`)은 뺍니다. 라이선스 본문은 각 패키지의 `LICENSE` · `LICENCE` · `COPYING` 파일이고, 본문이 같은 패키지끼리 묶습니다. 글꼴은 디자인 시스템의 `static/fonts/pretendard/LICENSE.txt`를 그대로 싣습니다.
- 이 페이지는 `dynamic = 'error'`라 요청 때 그리게 바뀌면 빌드가 실패합니다(배포된 함수에는 `node_modules`가 없다). 의존성을 바꾸면 다음 빌드에 저절로 반영됩니다.

## 디자인 시스템

`package.json`에 github 커밋으로 적습니다. `npm ci` 때 npm이 디자인 시스템 레포를 받아 devDependencies를 깔고 `prepare`로 `dist`를 빌드합니다. 자세한 받아 쓰는 법은 디자인 시스템 README의 "패키지로 받아 쓰기"에 있습니다.

- `src/app/globals.css`는 Tailwind 다음에 `@dearby/design-system/styles.css`(토큰 · Pretendard · 다크 · 기본 스타일)를 부르고, `@source`로 `node_modules/@dearby/design-system/dist`의 클래스 이름을 찾게 합니다.
- `allowScripts`: npm 11.19부터 git 의존성의 `prepare`도 허용 목록으로 확인해서 적어 둡니다. 커밋 없이 적었으니 버전을 올려도 고칠 필요가 없습니다.
- 글꼴은 Pretendard 다이나믹 서브셋(woff2 92개)이고 빌드하면 `.next/static/media`로 나갑니다. SIL OFL 1.1에 따라 라이선스 전문을 `public/licenses/Pretendard-LICENSE.txt`(주소 `/licenses/Pretendard-LICENSE.txt`)로 함께 냅니다. 디자인 시스템의 `static/fonts/pretendard/LICENSE.txt`를 그대로 복사한 파일입니다.

### 버전 올리기

```sh
npm install github:fixabley/dearby-design-system#<커밋>
cmp node_modules/@dearby/design-system/static/fonts/pretendard/LICENSE.txt public/licenses/Pretendard-LICENSE.txt
```

1. 디자인 시스템 `main`에서 쓸 커밋을 고릅니다.
2. 위 명령으로 package.json의 커밋과 package-lock.json을 함께 바꿉니다.
3. `cmp`가 다르다고 하면 라이선스 파일을 다시 복사합니다.
4. `npm run lint` · `npm run typecheck` · `npm run build`를 돌리고 화면을 확인한 뒤 함께 커밋합니다.

## 예시 화면

처음 화면(`/`)은 디자인 시스템 홈 시안을 예시 데이터(`@dearby/design-system/data`)로 그립니다. 예시 이미지는 패키지에 없어 홈에 쓰는 것만 `public/img`에 두었고, 실제 데이터로 바꿀 때 함께 지웁니다. 예시 데이터에는 시안 확인용 기관 이름 · 로고가 들어 있으니 이 화면 그대로 공개 배포하지 않습니다.
