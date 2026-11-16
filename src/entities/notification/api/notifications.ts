'use client';

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { authorizedFetch, useSession } from '@/entities/session';
import type { NotificationPage, NotificationSettings } from '../model/types';

// 내 알림과 알림 설정(docs/api/notification.md "내 알림" · "알림 설정"). 웹 푸시는 하지 않는다

const PAGE_SIZE = 20;
const useUserId = () => useSession((state) => state.user?.id ?? null);

/** 내 알림(최신순, 쪽 넘김). 꽉 찬 쪽 뒤에만 다음 쪽이 있다 */
export function useNotifications() {
  const userId = useUserId();
  return useInfiniteQuery({
    queryKey: ['notifications', userId, 'list'],
    queryFn: ({ pageParam }) =>
      authorizedFetch<NotificationPage>(
        `/v1/notifications/me?page=${pageParam}&size=${PAGE_SIZE}`,
      ),
    initialPageParam: 0,
    getNextPageParam: (last, _pages, page) =>
      last.items.length < PAGE_SIZE ? undefined : page + 1,
    enabled: userId !== null,
    // 알림 화면에 올 때마다 새로 받는다(1분 안에 온 알림도 보이게)
    refetchOnMount: 'always',
  });
}

/** 안 읽은 수(종 배지). 화면이 앞에 있는 동안 1분마다, 창으로 돌아올 때 다시 센다 */
export function useUnreadCount() {
  const userId = useUserId();
  return useQuery({
    queryKey: ['notifications', userId, 'unread'],
    queryFn: async () =>
      (
        await authorizedFetch<{ unreadCount: number }>(
          '/v1/notifications/me/unread-count',
        )
      ).unreadCount,
    enabled: userId !== null,
    refetchInterval: 60_000,
  });
}

/** 하나 읽음(PATCH /v1/notifications/{id}). 목록과 배지를 다시 받는다 */
export function useMarkRead() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      authorizedFetch<void>(`/v1/notifications/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: { read: true },
      }),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ['notifications', userId] }),
  });
}

/** 모두 읽음(PATCH /v1/notifications/me) */
export function useMarkAllRead() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      authorizedFetch<void>('/v1/notifications/me', {
        method: 'PATCH',
        body: { read: true },
      }),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ['notifications', userId] }),
  });
}

const settingsKey = (userId: string | null) => [
  'notification-settings',
  userId,
];

/** 알림 설정. 바꾼 적이 없으면 모두 켜짐이다 */
export function useNotificationSettings() {
  const userId = useUserId();
  return useQuery({
    queryKey: settingsKey(userId),
    queryFn: () =>
      authorizedFetch<NotificationSettings>('/v1/notification-settings/me'),
    enabled: userId !== null,
  });
}

/** 설정 바꾸기(PATCH, 준 칸만). 스위치는 바로 바뀌고 실패하면 되돌린다 */
export function useUpdateNotificationSettings() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const key = settingsKey(userId);
  return useMutation({
    mutationFn: (patch: Partial<NotificationSettings>) =>
      authorizedFetch<NotificationSettings>('/v1/notification-settings/me', {
        method: 'PATCH',
        body: patch,
      }),
    onMutate: (patch) => {
      const before = queryClient.getQueryData<NotificationSettings>(key);
      if (before) queryClient.setQueryData(key, { ...before, ...patch });
      return { before };
    },
    onError: (_error, _patch, context) =>
      context?.before && queryClient.setQueryData(key, context.before),
    onSuccess: (settings) => queryClient.setQueryData(key, settings),
  });
}
