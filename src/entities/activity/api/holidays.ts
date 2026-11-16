'use client';

import { useQuery } from '@tanstack/react-query';
import { ApiError, apiFetch } from '@/shared/api';
import { isUuid } from '@/shared/lib';
import type { Holidays } from '../model/holidays';

// 활동의 쉬는 날(GET /v1/activities/{id}/holidays, 토큰 없이). 공개 데이터라 활동 키 아래에 둔다

export const holidaysKey = (activityId: string) => [
  'activity',
  activityId,
  'holidays',
];

const EMPTY: Holidays = { holidays: [], overlaps: [] };

/** 쉬는 날 조회의 쿼리(여러 활동을 한꺼번에 받는 화면은 useQueries에 넘긴다). 쉬는 날이 없는 서버(404)면 빈 것으로 본다 */
export const holidaysQuery = (activityId: string) => ({
  queryKey: holidaysKey(activityId),
  queryFn: async () => {
    try {
      return await apiFetch<Holidays>(
        `/v1/activities/${encodeURIComponent(activityId)}/holidays`,
      );
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return EMPTY;
      throw error;
    }
  },
});

/** 활동의 쉬는 날과 쉬는 날에 겹치는 일정 */
export function useActivityHolidays(
  activityId: string,
  { enabled = true } = {},
) {
  return useQuery({
    ...holidaysQuery(activityId),
    enabled: enabled && isUuid(activityId),
  });
}
