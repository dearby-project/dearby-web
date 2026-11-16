'use client';

import { useRouter } from 'next/navigation';
import {
  targetOf,
  useMarkAllRead,
  useMarkRead,
  useNotifications,
  type AppNotification,
} from '@/entities/notification';
import { startNavigation } from '@/shared/lib';

const SEOUL_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' });
const SEOUL_TIME = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** 보낸 날(서울 `yyyy-MM-dd`)과 시각(`HH:mm`) */
export const dayOfNotification = (notification: AppNotification) =>
  SEOUL_DAY.format(new Date(notification.createdAt));
export const timeOfNotification = (notification: AppNotification) =>
  SEOUL_TIME.format(new Date(notification.createdAt));

/**
 * 알림 목록(시안 ㉗-g)의 흐름: 쪽마다 받은 알림을 id로 겹친 것을 걸러 보낸 날로 묶는다.
 * 누르면 열 곳으로 가고(targetOf) 안 읽었으면 읽음을 부른다(가는 것을 기다리지 않는다). 머리의 "모두 읽음"은 안 읽은 것이 있을 때만
 */
export function useNotificationsFlow() {
  const router = useRouter();
  const list = useNotifications();
  const read = useMarkRead();
  const readAll = useMarkAllRead();
  const seen = new Set<string>();
  const items = (list.data?.pages ?? [])
    .flatMap((page) => page.items)
    .filter((item) => !seen.has(item.id) && seen.add(item.id));
  const days: { day: string; items: AppNotification[] }[] = [];
  for (const item of items) {
    const day = dayOfNotification(item);
    const last = days.at(-1);
    if (last?.day === day) last.items.push(item);
    else days.push({ day, items: [item] });
  }
  return {
    loading: list.isPending,
    failed: list.isError && !list.data,
    retry: () => void list.refetch(),
    days,
    empty: !list.isPending && items.length === 0,
    hasUnread: items.some((item) => item.readAt === null),
    hasMore: list.hasNextPage,
    fetchingMore: list.isFetchingNextPage,
    moreFailed: list.isFetchNextPageError,
    more: () => void list.fetchNextPage(),
    readingAll: readAll.isPending,
    readAll: () => readAll.mutate(),
    open: (notification: AppNotification) => {
      if (notification.readAt === null) read.mutate(notification.id);
      const href = targetOf(notification);
      if (!href) return;
      startNavigation(href);
      router.push(href);
    },
  };
}

export type NotificationsFlow = ReturnType<typeof useNotificationsFlow>;
