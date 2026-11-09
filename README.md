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
| `npm run lint` | ESLint(eslint-config-next, FSD 계층 방향, 따옴표) |
| `npm run typecheck` | Next 경로 타입을 만든 뒤 tsc 검사 |

- `npm ci`(또는 `npm install`)를 하면 `prepare`가 커밋 전 검사 훅(`.githooks/pre-commit`)을 켭니다. 커밋할 때 전체 lint와 typecheck를 돌리고, 하나라도 실패하면 커밋이 막힙니다.
- 코드 모양은 `.editorconfig`를 따릅니다(2칸 들여쓰기, 작은따옴표, 세미콜론). IntelliJ도 이 파일의 `ij_*` 속성으로 정렬합니다.
- 따옴표는 디자인 시스템과 같고 ESLint가 검사합니다: 문자열은 작은따옴표(안에 작은따옴표가 있어 이스케이프를 피할 때만 큰따옴표), JSX 속성은 큰따옴표입니다. `npm run lint -- --fix`로 고칠 수 있습니다.
- CI(`.github/workflows/ci.yml`)는 PR과 main 푸시에서 이 레포 전용 자체 호스트 러너로 npm ci, lint, typecheck, build를 돌립니다.

## 환경 변수

`.env.local`에 적습니다. 이 파일은 커밋하지 않고(`.env.example`만 커밋), 비밀값은 레포에 두지 않습니다.

| 이름 | 기본값 | 설명 |
| --- | --- | --- |
| `API_ORIGIN` | `http://localhost:8080` | API 서버 주소(`/v1` 앞까지) |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | 없음 | 구글 웹 OAuth 클라이언트 id(공개 값). 비우면 구글 버튼을 숨긴다 |
| `NEXT_PUBLIC_DISCORD_CLIENT_ID` | 없음 | 디스코드 앱 Client ID(공개 값). 비우면 디스코드 버튼을 숨긴다 |

- 브라우저는 같은 주소의 `/v1/*`를 부르고 Next가 `API_ORIGIN`으로 넘깁니다(`next.config.ts`의 rewrites). 브라우저가 보기에는 같은 출처라 CORS가 필요 없습니다.
- rewrites는 `next dev`·`next build`를 시작할 때 값을 읽어 빌드 결과에 넣습니다. 운영에서는 빌드할 때 `API_ORIGIN`을 줘야 하며, `next start` 때 바꾸면 반영되지 않습니다. 로그인 라우트 핸들러(`src/app/api/auth`)는 같은 `API_ORIGIN`을 실행할 때 읽습니다.
- `NEXT_PUBLIC_` 값도 빌드할 때 화면 코드에 들어갑니다. 비밀 값(디스코드 Client Secret, 애플 키)은 웹에 두지 않고 서버에만 둡니다.

## 구조(FSD)

```
src/
  app/        Next 경로만(레이아웃 · 페이지 · 공급자). 화면은 views에서 가져온다
  views/      화면. FSD의 pages 계층이며 Next의 pages와 겹치지 않게 views라 부른다
  widgets/    여러 화면이 쓰는 큰 덩어리(app-shell: 사이드바와 화면 머리)
  features/   사용자 행동(theme-mode: 화면 모드 고르기, auth: 로그인 시트와 제공자 흐름)
  entities/   업무 개체(session: 로그인 상태와 refresh·로그인·로그아웃)
  shared/     공용(api: fetch 감싼 함수, lib: 미디어 쿼리, ui: 제공자 로고)
```

- 계층은 아래로만 참조합니다: shared < entities < features < widgets < views < app. 위 계층을 `@/`로 부르면 ESLint가 막습니다.
- 조각마다 `index.ts`로 바깥에 쓸 것만 내보냅니다.
- 부품 · 토큰 · 글꼴 · 다크 모드는 디자인 시스템 것을 그대로 씁니다. 웹에는 shadcn 부품(components.json)을 따로 두지 않습니다.
- 디자인 시스템 컴포넌트는 서버 컴포넌트에서도 그릴 수 있지만, `WebShell.Sidebar`처럼 점으로 꺼내는 부품은 `'use client'` 파일에서 조립합니다.

## 상태와 데이터

- 화면 상태는 Zustand입니다. `features/theme-mode`가 화면 모드(시스템 · 라이트 · 다크)를 localStorage에 저장하고 문서 루트의 `.dk`를 토글합니다. 새로고침할 때 밝은 화면이 비치지 않게 `<head>`의 짧은 스크립트가 첫 그림 전에 `.dk`를 붙입니다.
- 서버 데이터는 TanStack Query입니다. `src/app/providers.tsx`의 `QueryClientProvider`가 앱을 감쌉니다.
- API는 `shared/api`의 `apiFetch`로 부릅니다. 브라우저 전용이고, 실패하면 status, 서버가 준 안내 문장(detail), 경우를 나누는 `code`를 담은 `ApiError`를 던집니다.

## 로그인

애플 · 구글 · 디스코드 세 가지입니다(서버 [로그인 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/auth.md)). 화면 머리의 `로그인` 버튼이 로그인 시트를 엽니다. 좁은 화면(768 미만)은 아래에서 올라오는 바텀시트, 넓은 화면은 가운데 대화상자입니다(디자인 시스템 `Sheet` · `Dialog`).

| 제공자 | 흐름 | 웹 주소 |
| --- | --- | --- |
| 구글 | Google Identity Services 버튼(팝업). 시트를 열 때마다 `POST /v1/auth/google/nonce`로 nonce를 받아 넣고, 받은 ID 토큰을 `{idToken, nonce}`로 보낸다 | 없음 |
| 애플 | 웹 방식. `POST /v1/auth/apple-web/start`(verifier 해시) → 애플 → 서버 콜백이 결과 code를 붙여 웹으로 돌려보냄 → `{code, verifier}` | `/auth/apple/callback` |
| 디스코드 | PKCE. 웹이 verifier · state를 만들어 디스코드 인가 화면으로 보내고, 돌아오면 state를 확인한 뒤 `{code, codeVerifier, redirectUri}` | `/auth/discord/callback` |

- 떠나기 전에 verifier와 돌아갈 화면을 `sessionStorage`(그 탭에만 남는다)에 두고, 콜백 페이지가 한 번 꺼내 씁니다. 로그인하면 떠났던 화면으로 돌아갑니다.
- 서버가 그 제공자를 꺼 두면(503 `PROVIDER_DISABLED`) 버튼을 숨깁니다. 클라이언트 id 환경 변수가 비어 있어도 숨깁니다.
- 로그인 응답의 `roles`에 `DELETED`가 있으면 탈퇴 계정 안내와 로그아웃만 보입니다. 복구 흐름은 서버의 탈퇴 보관 결정(dearby-server #22) 뒤에 붙입니다.

### 토큰 보관(BFF)

로그인 교환 · refresh · 로그아웃은 브라우저가 서버를 직접 부르지 않고 이 웹의 라우트 핸들러(`src/app/api/auth`)를 거칩니다.

| 경로(모두 POST) | 하는 일 |
| --- | --- |
| `/api/auth/login/{google\|apple-web\|discord}` | 본문을 서버 `POST /v1/auth/{provider}`로 넘기고, 받은 refresh token은 쿠키에 넣은 뒤 `{accessToken, user}`만 돌려준다 |
| `/api/auth/refresh` | 쿠키의 refresh token으로 새 쌍을 받아 쿠키를 바꾼다. 서버가 401이면 쿠키를 지우고, 서버 오류 · 연결 실패면 쿠키를 남긴다 |
| `/api/auth/logout` | 서버의 refresh token을 무효로 하고 쿠키를 지운다 |

- 쿠키 `dearby_refresh`: httpOnly, SameSite=Lax, Path=`/api/auth`(이 경로에만 실린다), 90일(서버 refresh token 수명), 운영 빌드에서 Secure. 자바스크립트는 refresh token을 보지 못합니다.
- access token(1분)은 메모리(Zustand, `entities/session`)에만 둡니다. 새로고침하면 사라지고, 처음 열 때 `/api/auth/refresh`로 다시 받습니다.
- CSRF: 세 경로 모두 POST만 받고, `Origin`이 요청 받은 주소(`Host`, 프록시 뒤면 `X-Forwarded-Host`)와 다르면 403입니다.
- refresh token은 쓸 때마다 바뀝니다. 같은 브라우저의 탭들이 같은 쿠키로 동시에 refresh하면 늦은 쪽이 401을 받고 쿠키를 지우므로, refresh · 로그인 · 로그아웃은 Web Locks(`navigator.locks`)로 탭 사이에서 하나씩 돌고 한 탭 안의 동시 refresh는 하나로 합칩니다.

### 제공자 설정

실제 로그인에는 아래 등록과 값이 필요합니다. 키 값은 레포에 두지 않습니다. 로컬 주소의 포트는 실제로 띄운 웹 개발 서버의 포트와 같아야 합니다(`npm run dev`는 3000).

| 제공자 | 등록할 곳과 값 | 웹 환경 변수 | 서버 환경 변수 |
| --- | --- | --- | --- |
| 구글 | Google Cloud 콘솔 › API 및 서비스 › 사용자 인증 정보 › OAuth 클라이언트 ID(웹 애플리케이션) › 승인된 JavaScript 원본: `http://localhost`, `http://localhost:3000`, `https://<웹 도메인>`. 팝업 방식이라 리디렉션 URI는 쓰지 않는다 | `NEXT_PUBLIC_GOOGLE_CLIENT_ID` = 그 웹 클라이언트 id | `GOOGLE_CLIENT_IDS`에 같은 id(iOS · Android id와 쉼표로 함께) |
| 디스코드 | 개발자 포털 › 앱 › OAuth2 › Redirects: `http://localhost:3000/auth/discord/callback`, `https://<웹 도메인>/auth/discord/callback` | `NEXT_PUBLIC_DISCORD_CLIENT_ID` = Client ID | `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `DISCORD_REDIRECT_URIS`(위 Redirects와 글자 그대로 같은 값, 앱 scheme과 쉼표로 함께) |
| 애플 | Apple Developer › Identifiers › Services IDs › Sign in with Apple › Configure: Domains and Subdomains에 서버 도메인, Return URLs에 `https://<서버 도메인>/v1/auth/apple-web/callback`(https만, localhost 안 됨) | 없음(서버가 인가 주소를 만든다) | `APPLE_SERVICES_ID`, `APPLE_CALLBACK_URL`(위 Return URL), `APPLE_CLIENT_IDS`(iOS 번들 ID와 Services ID), `APPLE_TEAM_ID` · `APPLE_KEY_ID` · `APPLE_PRIVATE_KEY_PATH`(.p8 키) |

- 애플 웹 방식은 서버 콜백이 결과를 돌려보낼 주소가 지금 하나뿐입니다(서버 설정 `dearby.apple.app-redirect-uri`, 기본 `dearby://auth/apple`, Android 앱용). 같은 서버로 웹도 받으려면 서버가 시작할 때 받은 돌아갈 주소(허용 목록)로 보내도록 바뀌어야 합니다. 그 전에는 로컬 확인만 서버를 `DEARBY_APPLE_APPREDIRECTURI=http://localhost:3000/auth/apple/callback`으로 띄워서 합니다.
- 구글 버튼이 출처를 확인할 수 있게 `Referrer-Policy`는 `strict-origin-when-cross-origin`(구글 권장, 브라우저 기본값)입니다.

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
