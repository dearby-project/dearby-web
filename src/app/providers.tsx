'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { Toaster } from '@dearby/design-system';
import { isPublicActivityQuery } from '@/entities/activity';
import { SessionBootstrap, useSession } from '@/entities/session';
import { GuestClaim } from '@/features/claim-guest-cards';
import { CreateProfileModal } from '@/features/create-profile';
import { ThemeModeSync } from '@/features/theme-mode';
import { ApiError } from '@/shared/api';
import { watchScrollbars } from '@/shared/lib';
import { PendingScreens } from '@/widgets/app-shell';
import { pendingScreenOf } from './pending-screens';

// 4xx(404 PROFILE_NOT_FOUND 등)는 다시 불러도 같으니 바로 오류로 보이고, 연결 실패·5xx만 두 번 더 해 본다
const retry = (failures: number, error: Error) =>
  !(error instanceof ApiError && error.status < 500) && failures < 2;

// 토스트는 탭 막대 위 24(시안 .toast bottom 112 = 막대 아래 24 + 막대 64 + 24). 막대 아래 위치는 웹 셸의 --bar-bottom과 같은 값
const TOAST_OFFSET = {
  bottom: 'calc(max(24px, env(safe-area-inset-bottom)) + 88px)',
};

// 불러온 데이터는 1분 동안 다시 부르지 않는다(#50). 기본값 0이면 탭으로 화면을 오갈 때마다 다시 부른다.
// 웹에서 고친 것은 변경마다 캐시를 바로 고치거나 무효로 해 기다리지 않고, 다른 기기에서 고친 것은 1분이 지난 뒤 화면을 열 때 받는다
const staleTime = 60_000;

/**
 * 앱 전체 공급자, 화면 모드 동기화, 로그인 상태 되찾기, 처음 로그인 모달(프로필 만들기), 게스트로 받아 둔 명함 옮기기(GuestClaim), 토스트(디자인 시스템 Toaster 하나).
 * QueryClient는 서버 요청끼리 나눠 쓰지 않게 컴포넌트 안에서 한 번만 만든다.
 * 처음 로그인 모달은 셸 밖(디스코드 콜백 등)에서 로그인해도 이어지도록 여기에 둔다.
 * 셸이 가는 중에 그릴 도착 화면(PendingScreens)은 화면(views)의 스켈레톤을 쓰므로 여기서 준다.
 * 스크롤하는 동안만 스크롤바를 보이게 하는 듣기(watchScrollbars, #91)도 앱에 하나라 여기서 건다.
 */
export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({ defaultOptions: { queries: { retry, staleTime } } }),
  );
  // 로그인한 사용자가 바뀌면(로그아웃 · 탈퇴 · 다른 계정으로 로그인) 앞 사람이 불러온 데이터를 모두 버린다(#50).
  // 내 프로필처럼 사용자마다 나눈 키는 원래 섞이지 않지만, 핸들 확인처럼 키에 사용자가 없는 답은 남아 다음 사람에게 보였다
  useEffect(
    () =>
      useSession.subscribe((state, previous) => {
        if (state.user?.id !== previous.user?.id)
          // 활동 · 조직 같은 공개 데이터(키가 활동이거나 meta.public)는 사용자와 상관없어 남긴다(지우면 로그인 상태를 되찾을 때마다 홈 목록이 스켈레톤으로 돌아간다)
          queryClient.removeQueries({
            predicate: (query) =>
              !isPublicActivityQuery(query.queryKey) && !query.meta?.public,
          });
      }),
    [queryClient],
  );
  useEffect(watchScrollbars, []);
  return (
    <QueryClientProvider client={queryClient}>
      <PendingScreens value={pendingScreenOf}>
        <ThemeModeSync />
        <SessionBootstrap />
        {children}
        <CreateProfileModal />
        <GuestClaim />
      </PendingScreens>
      <Toaster offset={TOAST_OFFSET} mobileOffset={TOAST_OFFSET} />
    </QueryClientProvider>
  );
}
