'use client';

import type { ReactNode } from 'react';
import { Sidebar, TopBar, WebShell, type NavKey } from '@dearby/design-system';
import { AuthAction } from '@/features/auth';
import { ThemeModeToggle } from '@/features/theme-mode';

/** 웹 셸: 왼쪽 사이드바와 오른쪽 화면 머리(로그인·화면 모드 고르기) 아래 내용. 디자인 시스템 WebShell은 1280 폭 시안 기준이다. */
export function AppShell({ active, title, children }: { active: NavKey; title: string; children: ReactNode }) {
  return (
    <WebShell height={820}>
      <WebShell.Sidebar>
        <Sidebar active={active} />
      </WebShell.Sidebar>
      <WebShell.Main>
        <TopBar
          title={title}
          right={
            <div className="flex items-center gap-3">
              <AuthAction />
              <ThemeModeToggle />
            </div>
          }
        />
        {children}
      </WebShell.Main>
    </WebShell>
  );
}
