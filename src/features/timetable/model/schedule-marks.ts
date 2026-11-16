'use client';

import { useQueries } from '@tanstack/react-query';
import { holidaysQuery, type Holiday } from '@/entities/activity';
import {
  useConfirmedActivities,
  type MyActivity,
} from '@/entities/participation';

// 내 시간표 · 홈의 오늘의 쉬는 날(계약 02 "쉬는 날과 보강").
// 바뀐 회차 · 취소 · 보강은 서버가 칸에 싣는다(#267, MineBlock의 changed · cancelled · makeup). 쉬는 날에 빠진 반복 회차는 칸이 없어
// 확정된 내 활동 가운데 반복 일정이 있는 활동의 쉬는 날(GET /v1/activities/{id}/holidays)을 따로 받아 줄로 둔다

/** 내 활동의 쉬는 날 하나 */
export type ActivityHoliday = {
  key: string;
  activityId: string;
  activityName: string;
  holiday: Holiday;
};

const repeating = (activity: MyActivity) =>
  activity.resolved.schedules.some((schedule) => schedule.repeat);

/** from ~ to(서울 yyyy-MM-dd, 그날 포함)에 걸친 쉬는 날(시작 순). 받지 못하면 빈 목록이다 */
export function useHolidaysIn(from: string, to: string): ActivityHoliday[] {
  const { data: activities = [] } = useConfirmedActivities();
  const withRepeat = activities.filter(repeating);
  const holidays = useQueries({
    queries: withRepeat.map((activity) => holidaysQuery(activity.activityId)),
  });
  return withRepeat
    .flatMap((activity, index) =>
      (holidays[index]?.data?.holidays ?? [])
        .filter((holiday) => holiday.from <= to && holiday.to >= from)
        .map((holiday) => ({
          key: `${activity.activityId}:${holiday.id}`,
          activityId: activity.activityId,
          activityName: activity.activity.name,
          holiday,
        })),
    )
    .sort((a, b) => a.holiday.from.localeCompare(b.holiday.from));
}
