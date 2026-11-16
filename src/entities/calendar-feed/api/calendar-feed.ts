'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authorizedFetch, useSession } from '@/entities/session';

// 캘린더 구독 주소(dearby-server docs/api/calendar-feed.md). 회원마다 하나이고 캘린더 앱이 주기적으로 가져간다

/** 구독 주소: url은 "URL로 구독"에 넣는 https 주소, webcalUrl은 누르면 기기 캘린더 앱이 구독 창을 여는 같은 주소 */
export type CalendarFeed = {
  url: string;
  webcalUrl: string;
  createdAt: string;
};

const PATH = '/v1/calendar-feeds/me';
const feedKey = (userId: string | null) => ['calendar-feed', userId];

/** 내 구독 주소(GET, 처음 부르면 서버가 만든다) */
export function useCalendarFeed() {
  const userId = useSession((state) => state.user?.id ?? null);
  return useQuery({
    queryKey: feedKey(userId),
    queryFn: () => authorizedFetch<CalendarFeed>(PATH),
    enabled: userId !== null,
  });
}

/** 새 주소 만들기(POST). 이전 주소는 그 순간부터 404라 캘린더 앱에 새 주소를 넣어야 한다 */
export function useRenewCalendarFeed() {
  const userId = useSession((state) => state.user?.id ?? null);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => authorizedFetch<CalendarFeed>(PATH, { method: 'POST' }),
    onSuccess: (feed) => queryClient.setQueryData(feedKey(userId), feed),
  });
}
