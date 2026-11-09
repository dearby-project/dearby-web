'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { SessionBootstrap } from '@/entities/session';
import { CreateProfileModal } from '@/features/create-profile';
import { ThemeModeSync } from '@/features/theme-mode';
import { ApiError } from '@/shared/api';

// 4xx(404 PROFILE_NOT_FOUND 등)는 다시 불러도 같으니 바로 오류로 보이고, 연결 실패·5xx만 두 번 더 해 본다
const retry = (failures: number, error: Error) =>
  !(error instanceof ApiError && error.status < 500) && failures < 2;

/**
 * 앱 전체 공급자, 화면 모드 동기화, 로그인 상태 되찾기, 처음 로그인 모달(프로필 만들기). QueryClient는 서버 요청끼리 나눠 쓰지 않게 컴포넌트 안에서 한 번만 만든다.
 * 처음 로그인 모달은 셸 밖(디스코드 콜백 등)에서 로그인해도 이어지도록 여기에 둔다.
 */
export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry } } }),
  );
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeModeSync />
      <SessionBootstrap />
      {children}
      <CreateProfileModal />
    </QueryClientProvider>
  );
}
