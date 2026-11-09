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

- 브라우저는 같은 주소의 `/v1/*`를 부르고 Next가 `API_ORIGIN`으로 넘깁니다(`next.config.ts`의 rewrites). 브라우저가 보기에는 같은 출처라 CORS가 필요 없습니다.
- rewrites는 `next dev`·`next build`를 시작할 때 값을 읽어 빌드 결과에 넣습니다. 운영에서는 빌드할 때 `API_ORIGIN`을 줘야 하며, `next start` 때 바꾸면 반영되지 않습니다.

## 구조(FSD)

```
src/
  app/        Next 경로만(레이아웃 · 페이지 · 공급자). 화면은 views에서 가져온다
  views/      화면. FSD의 pages 계층이며 Next의 pages와 겹치지 않게 views라 부른다
  widgets/    여러 화면이 쓰는 큰 덩어리(app-shell: 사이드바와 화면 머리)
  features/   사용자 행동(theme-mode: 화면 모드 고르기)
  entities/   업무 개체(아직 비어 있음)
  shared/     공용(api: fetch 감싼 함수)
```

- 계층은 아래로만 참조합니다: shared < entities < features < widgets < views < app. 위 계층을 `@/`로 부르면 ESLint가 막습니다.
- 조각마다 `index.ts`로 바깥에 쓸 것만 내보냅니다.
- 부품 · 토큰 · 글꼴 · 다크 모드는 디자인 시스템 것을 그대로 씁니다. 웹에는 shadcn 부품(components.json)을 따로 두지 않습니다.
- 디자인 시스템 컴포넌트는 서버 컴포넌트에서도 그릴 수 있지만, `WebShell.Sidebar`처럼 점으로 꺼내는 부품은 `'use client'` 파일에서 조립합니다.

## 상태와 데이터

- 화면 상태는 Zustand입니다. `features/theme-mode`가 화면 모드(시스템 · 라이트 · 다크)를 localStorage에 저장하고 문서 루트의 `.dk`를 토글합니다. 새로고침할 때 밝은 화면이 비치지 않게 `<head>`의 짧은 스크립트가 첫 그림 전에 `.dk`를 붙입니다.
- 서버 데이터는 TanStack Query입니다. `src/app/providers.tsx`의 `QueryClientProvider`가 앱을 감쌉니다.
- API는 `shared/api`의 `apiFetch`로 부릅니다. 브라우저 전용이고, 실패하면 status와 서버가 준 안내 문장(detail)을 담은 `ApiError`를 던집니다. 로그인은 아직 연결하지 않았습니다.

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
