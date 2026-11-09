'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { SessionBootstrap } from '@/entities/session';
import { ThemeModeSync } from '@/features/theme-mode';

/** 앱 전체 공급자, 화면 모드 동기화, 로그인 상태 되찾기. QueryClient는 서버 요청끼리 나눠 쓰지 않게 컴포넌트 안에서 한 번만 만든다. */
export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeModeSync />
      <SessionBootstrap />
      {children}
    </QueryClientProvider>
  );
}
