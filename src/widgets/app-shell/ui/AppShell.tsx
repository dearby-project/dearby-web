'use client';

import type { ReactNode } from 'react';
import { TabBar, TopBar, type NavKey } from '@dearby/design-system';
import {
  AuthAction,
  LoginModal,
  SignInGate,
  useSignedInNavigate,
} from '@/features/auth';

// 메뉴가 가는 주소(웹 시안 "주소 규칙"). 발견은 아직 화면이 없다
const PATHS: Record<NavKey, string | null> = {
  home: '/',
  discover: null,
  cards: '/cards/mine',
  profile: '/profile',
};

/**
 * 웹 셸: 모든 폭에서 화면 머리와 내용을 가운데 한 열(최대 680, 안쪽 좌우 24)로 두고, 탭 막대는 아래 가운데에 떠 있다.
 * 막대는 시안 .tabs(아래 24, 좌우 18, 높이 64)를 따르고 넓은 화면에서는 440까지만 넓힌다(디자인 시스템 FloatingBar 폭).
 * 스크롤은 페이지(문서) 전체가 하고 화면 머리는 위에 붙는다. 내용이 그 아래로 지나갈 때를 위해 시안 상단 바(.mtop)의 배경을 늘 깔아 둔다
 * (맨 위에서는 바탕과 같아 보이지 않는다). 라이트는 바탕 .82에 흐림 16, 다크는 흐림 없이 바탕색이 78%부터 투명해지는 그러데이션.
 * 막대 아래 위치(--bar-bottom)는 24와 iOS 아래 안전 영역 중 큰 값이다. 내용은 막대 뒤로 지나가며, 마지막 줄이 가리지 않게
 * 막대 위로 32를 더 띄운다(안전 영역이 없으면 시안 .home의 아래 여백 120). 떠 있는 버튼이 있으면 그 높이와 간격(52 + 12)만큼 더 띄운다.
 * 명함·내 프로필은 로그인하지 않았으면 이동하지 않고 로그인 시트를 연다.
 * title은 화면 제목이고 홈만 글자 로고(Wordmark)를 넘긴다.
 * 화면 머리 오른쪽 끝은 모든 화면에서 같은 고정 자리다(AuthAction: 로그인했으면 설정 · 알림, 아니면 로그인).
 * actions는 그 왼쪽의 화면 액션(수정)이고 사이에 구분선을 둔다(시안 ㉗-a). active가 없으면(다른 사람 프로필·알림) 고른 메뉴가 없다.
 * 화면 액션은 버튼 하나까지다. 둘 이상이면 버튼을 모두 빼고 ⋯ 버튼 하나의 드롭다운(디자인 시스템 DropdownMenu)에 넣는다(#52 사용자 결정, 아직 그런 화면 없음).
 * 편집을 마치는 완료는 머리가 아니라 floating이다: 탭 막대 위 12에 막대와 같은 폭으로 떠 있다(iOS 아래 검색창처럼, #55 사용자 결정).
 */
export function AppShell({
  active,
  title,
  actions,
  floating,
  children,
}: {
  active?: NavKey;
  title: ReactNode;
  actions?: ReactNode;
  floating?: ReactNode;
  children: ReactNode;
}) {
  const navigate = useSignedInNavigate();
  const go = (key: string) => {
    const path = PATHS[key as NavKey];
    if (path) void navigate(path);
  };
  return (
    <div className="flex min-h-dvh flex-col [--bar-bottom:max(24px,env(safe-area-inset-bottom))]">
      <div className="sticky top-0 z-20 mx-auto w-full max-w-[680px] bg-background/82 backdrop-blur-[16px] dark:bg-transparent dark:bg-linear-to-b dark:from-background dark:from-78% dark:to-transparent dark:backdrop-blur-none">
        <TopBar
          title={title}
          right={
            <div className="flex items-center gap-3">
              {actions && (
                <>
                  {actions}
                  <span aria-hidden className="h-5 w-px bg-border" />
                </>
              )}
              <AuthAction />
            </div>
          }
        />
      </div>
      <main
        className={`mx-auto flex w-full max-w-[680px] flex-1 flex-col px-6 ${floating ? 'pb-[calc(var(--bar-bottom)+160px)]' : 'pb-[calc(var(--bar-bottom)+96px)]'}`}
      >
        <SignInGate>{children}</SignInGate>
      </main>
      <div className="fixed inset-x-[18px] bottom-(--bar-bottom) z-30 mx-auto flex max-w-[440px] flex-col gap-3">
        {floating}
        <nav aria-label="탐색">
          {/* 고른 탭이 없으면 TabBar는 민트 면을 그리지 않는다 */}
          <TabBar active={active as NavKey} onNavigate={go} />
        </nav>
      </div>
      <LoginModal />
    </div>
  );
}
