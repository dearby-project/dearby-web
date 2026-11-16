'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authorizedFetch } from '@/entities/session';
import { apiFetch } from '@/shared/api';
import type { OccurrenceChange, Place } from '../model/activity';
import type { Holidays } from '../model/holidays';
import { holidaysKey } from './holidays';

// 호스트의 쉬는 날 · 회차 예외 · 보강(docs/api/activity.md "쉬는 날과 회차 예외", 서버 #262). 활동 본문 PUT과 따로 된 주소다.
// 운영자 또는 activity.edit. 바꾸면 그 활동(일정의 exceptions · makeup · occurrences)과 타임라인 · 쉬는 날을 다시 받는다

/** 쉬는 날 하나의 요청: id는 받은 것(빼면 새 것), to는 빼면 하루 */
export type HolidayInput = {
  id?: string;
  from: string;
  to?: string;
  name?: string | null;
};

/** 회차 하나 고치기 · 취소의 요청. cancelled면 다른 칸은 뺀다 */
export type OccurrenceChangeInput = {
  date: string;
  cancelled?: boolean;
  title?: string;
  fromTime?: string;
  toTime?: string;
  place?: Partial<Place>;
  onlineUrl?: string;
};

const activityPath = (id: string) =>
  `/v1/activities/${encodeURIComponent(id)}` as const;
const schedulePath = (id: string) =>
  `/v1/schedules/${encodeURIComponent(id)}` as const;

/** 그 활동 아래 키를 모두 다시 받는다(활동 · 타임라인 · 쉬는 날 · 시간표) */
function useRefresh(activityId: string) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['activity', activityId] }),
      queryClient.invalidateQueries({ queryKey: ['timetable', activityId] }),
    ]);
}

/** 쉬는 날을 통째로 바꾼다(PUT …/holidays, 100개까지). 응답(쉬는 날 · 겹치는 일정)을 그대로 캐시에 넣는다 */
export function useSaveHolidays(activityId: string) {
  const queryClient = useQueryClient();
  const refresh = useRefresh(activityId);
  return useMutation({
    mutationFn: (holidays: HolidayInput[]) =>
      authorizedFetch<Holidays>(`${activityPath(activityId)}/holidays`, {
        method: 'PUT',
        body: { holidays },
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(holidaysKey(activityId), data);
      return refresh();
    },
  });
}

/** 공휴일 불러오기(GET …/holiday-candidates, 토큰 없이, 저장하지 않는다): 활동 기간(모르면 오늘부터 1년)의 대한민국 공휴일 */
export function useHolidayCandidates(
  activityId: string,
  { enabled = true } = {},
) {
  return useQuery({
    queryKey: ['activity', activityId, 'holiday-candidates'],
    queryFn: async () =>
      (
        await apiFetch<{ items: { date: string; name: string }[] }>(
          `${activityPath(activityId)}/holiday-candidates`,
        )
      ).items,
    enabled,
  });
}

/** "이 일정만" 고치기 · 취소(PUT /v1/schedules/{id}/exceptions). 취소하면 서버가 확정된 참가자에게 알린다 */
export function useChangeOccurrence(activityId: string) {
  const refresh = useRefresh(activityId);
  return useMutation({
    mutationFn: ({
      scheduleId,
      change,
    }: {
      scheduleId: string;
      change: OccurrenceChangeInput;
    }) =>
      authorizedFetch<{ exceptions: OccurrenceChange[] }>(
        `${schedulePath(scheduleId)}/exceptions`,
        { method: 'PUT', body: change },
      ),
    onSuccess: () => refresh(),
  });
}

/** 회차 예외 지우기(DELETE …/exceptions?date=): 규칙대로 되돌린다 */
export function useRestoreOccurrence(activityId: string) {
  const refresh = useRefresh(activityId);
  return useMutation({
    mutationFn: ({ scheduleId, date }: { scheduleId: string; date: string }) =>
      authorizedFetch<{ exceptions: OccurrenceChange[] }>(
        `${schedulePath(scheduleId)}/exceptions?date=${encodeURIComponent(date)}`,
        { method: 'DELETE' },
      ),
    onSuccess: () => refresh(),
  });
}

/** "이 일정부터" 나누기(POST …/splits {date}): 그 날짜부터 새 반복 일정이 된다 */
export function useSplitSchedule(activityId: string) {
  const refresh = useRefresh(activityId);
  return useMutation({
    mutationFn: ({ scheduleId, date }: { scheduleId: string; date: string }) =>
      authorizedFetch<{ scheduleId: string; newScheduleId: string }>(
        `${schedulePath(scheduleId)}/splits`,
        { method: 'POST', body: { date } },
      ),
    onSuccess: () => refresh(),
  });
}

/** 보강 표시 붙이기(PUT) · 떼기(DELETE) /v1/schedules/{id}/makeup. 반복이 아닌 일정만 */
export function useSetMakeup(activityId: string) {
  const refresh = useRefresh(activityId);
  return useMutation({
    mutationFn: ({ scheduleId, on }: { scheduleId: string; on: boolean }) =>
      authorizedFetch<void>(`${schedulePath(scheduleId)}/makeup`, {
        method: on ? 'PUT' : 'DELETE',
      }),
    onSuccess: () => refresh(),
  });
}
