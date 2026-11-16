'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authorizedFetch, useSession } from '@/entities/session';
import { ApiError } from '@/shared/api';
import type {
  MyActivityTimetable,
  MyTimetable,
  Timetable,
  Today,
} from '../model/types';

// 시간표 조회와 담기(dearby-server docs/api/timetable.md). 조회는 토큰 없이도 되지만 담은 것 · 접속 링크가 사람마다 달라 키에 사용자를 둔다

const useUserId = () => useSession((state) => state.user?.id ?? null);
const activityPath = (activityId: string) =>
  `/v1/activities/${encodeURIComponent(activityId)}/timetable` as const;

/** "전체" 보기. 시간표가 없는 서버(404)거나 시간표가 없으면 sections가 빈 것으로 본다 */
export function useTimetable(activityId: string, { enabled = true } = {}) {
  const userId = useUserId();
  const status = useSession((state) => state.status);
  return useQuery({
    queryKey: ['timetable', activityId, userId],
    queryFn: async (): Promise<Timetable | null> => {
      try {
        return await authorizedFetch<Timetable>(activityPath(activityId));
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
    // 로그인 상태를 되찾는 동안은 기다린다(담은 것 없이 받은 답이 남지 않게)
    enabled: enabled && status !== 'loading',
  });
}

/** 이 활동의 내 일정(확정된 참가자만, 아니면 409 NOT_PARTICIPANT) */
export function useMyActivityTimetable(
  activityId: string,
  { enabled = true } = {},
) {
  const userId = useUserId();
  return useQuery({
    queryKey: ['timetable', activityId, userId, 'mine'],
    queryFn: () =>
      authorizedFetch<MyActivityTimetable>(`${activityPath(activityId)}/mine`),
    enabled: enabled && userId !== null,
  });
}

/**
 * 골라 담는 항목 담기 · 빼기(PUT · DELETE /v1/timetable-picks/{itemId}). 확정된 참가자만(409 NOT_PARTICIPANT).
 * 담기의 응답에 시간이 겹치는 내 다른 항목(overlapItemIds)이 온다. 끝나면 그 활동의 시간표와 내 시간표를 다시 받는다
 */
export function usePick(activityId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ itemId, pick }: { itemId: string; pick: boolean }) =>
      pick
        ? authorizedFetch<{ overlapItemIds: string[] }>(
            `/v1/timetable-picks/${encodeURIComponent(itemId)}`,
            { method: 'PUT' },
          )
        : (await authorizedFetch<void>(
            `/v1/timetable-picks/${encodeURIComponent(itemId)}`,
            { method: 'DELETE' },
          ),
          { overlapItemIds: [] }),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['timetable', activityId] }),
        queryClient.invalidateQueries({ queryKey: ['my-timetable'] }),
      ]),
  });
}

/** 내 시간표(from ~ to, 서울 yyyy-MM-dd, 31일까지) */
export function useMyTimetable(from: string, to: string) {
  const userId = useUserId();
  return useQuery({
    queryKey: ['my-timetable', userId, from, to],
    queryFn: () =>
      authorizedFetch<MyTimetable>(`/v1/timetables/me?from=${from}&to=${to}`),
    enabled: userId !== null,
  });
}

/** 홈의 오늘 카드(GET /v1/timetables/me/today). 없는 서버(404)면 빈 오늘이다 */
export function useTodayTimetable() {
  const userId = useUserId();
  return useQuery({
    queryKey: ['my-timetable', userId, 'today'],
    queryFn: async (): Promise<Today> => {
      try {
        return await authorizedFetch<Today>('/v1/timetables/me/today');
      } catch (error) {
        if (error instanceof ApiError && error.status === 404)
          return { date: '', cards: [] };
        throw error;
      }
    },
    enabled: userId !== null,
    refetchInterval: 60_000,
  });
}
