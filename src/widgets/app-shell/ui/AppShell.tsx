'use client';

import type { ReactNode } from 'react';
import { Sidebar, TabBar, TopBar, type NavKey } from '@dearby/design-system';
import {
  AuthAction,
  LoginModal,
  SignInGate,
  useSignedInNavigate,
} from '@/features/auth';
import { ThemeModeToggle } from '@/features/theme-mode';

// 메뉴가 가는 주소(웹 시안 "주소 규칙"). 발견은 아직 화면이 없다
const PATHS: Record<NavKey, string | null> = {
  home: '/',
  discover: null,
  cards: '/cards/mine',
  profile: '/profile',
};

/**
 * 웹 셸: 768 이상은 왼쪽 사이드바, 그보다 좁으면 아래 탭 막대(웹 시안 "웹에서 다른 것"). 위에는 화면 머리(로그인, 맨 끝 다크 모드).
 * 디자인 시스템 WebShell은 1280·820 고정 시안 틀이라 같은 짜임(사이드바 220 + 내용)을 여기서 화면 크기에 맞게 짠다.
 * 명함·내 프로필은 로그인하지 않았으면 이동하지 않고 로그인 시트를 연다.
 * actions는 화면 머리 오른쪽의 화면 액션(수정·완료)이고 구분선 왼쪽에 둔다(시안 ㉗-a). active가 없으면(다른 사람 프로필) 고른 메뉴가 없다.
 */
export function AppShell({
  active,
  title,
  actions,
  children,
}: {
  active?: NavKey;
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const navigate = useSignedInNavigate();
  const go = (key: string) => {
    const path = PATHS[key as NavKey];
    if (path) void navigate(path);
  };
  return (
    <div className="flex h-dvh bg-background text-foreground">
      <div className="hidden shrink-0 md:block">
        <Sidebar active={active} onNavigate={go} />
      </div>
      <main className="relative flex min-w-0 flex-1 flex-col">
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
              <ThemeModeToggle />
            </div>
          }
        />
        <SignInGate>{children}</SignInGate>
        <div className="shrink-0 px-4 pb-4 pt-2 md:hidden">
          {/* 고른 탭이 없으면 TabBar는 민트 면을 그리지 않는다 */}
          <TabBar active={active as NavKey} onNavigate={go} />
        </div>
      </main>
      <LoginModal />
    </div>
  );
}
