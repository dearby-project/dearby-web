'use client';

import { useQueries } from '@tanstack/react-query';
import { holidaysQuery, type Holiday } from '@/entities/activity';
import {
  useConfirmedActivities,
  type MyActivity,
} from '@/entities/participation';
import type { MineBlock } from '@/entities/timetable';

// 내 시간표 · 홈의 오늘에 바뀐 일정을 겹친다(계약 02 "반복 일정" · "쉬는 날과 보강").
// 칸(block)에는 바뀐 것이 실리지 않아, 확정된 내 활동의 해석한 일정(회차 예외 · 보강)과 활동의 쉬는 날을 맞춰 본다.
// 취소한 회차와 쉬는 날의 회차는 칸으로 오지 않으므로 따로 줄로 만든다

/** 취소한 회차 하나 */
export type CancelledOccurrence = {
  key: string;
  activityId: string;
  activityName: string;
  title: string;
  date: string;
};

/** 내 활동의 쉬는 날 하나 */
export type ActivityHoliday = {
  key: string;
  activityId: string;
  activityName: string;
  holiday: Holiday;
};

const repeating = (activity: MyActivity) =>
  activity.resolved.schedules.some((schedule) => schedule.repeat);

/**
 * from ~ to(서울 yyyy-MM-dd, 그날 포함) 사이의 바뀐 일정.
 * - markOf(block): 그 칸이 "이 일정만" 고친 회차인지(changed) · 보강 일정인지(makeup)
 * - cancelled: 그 사이 취소한 회차(날짜 순)
 * - holidays: 그 사이에 걸친 쉬는 날(반복 일정이 있는 활동만, 시작 순)
 * 받지 못하면 아무것도 겹치지 않는다(시간표는 그대로 보인다)
 */
export function useScheduleMarks(from: string, to: string) {
  const { data: activities = [] } = useConfirmedActivities();
  const withRepeat = activities.filter(repeating);
  const holidays = useQueries({
    queries: withRepeat.map((activity) => holidaysQuery(activity.activityId)),
  });
  const byId = new Map(activities.map((item) => [item.activityId, item]));

  const markOf = (block: MineBlock) => {
    const schedule = byId
      .get(block.activityId)
      ?.resolved.schedules.find((item) => item.id === block.scheduleId);
    const date = block.from?.date;
    return {
      changed:
        date !== undefined &&
        (schedule?.exceptions ?? []).some(
          (change) => change.date === date && !change.cancelled,
        ),
      makeup: schedule?.makeup === true,
    };
  };

  const cancelled: CancelledOccurrence[] = activities
    .flatMap((activity) =>
      activity.resolved.schedules.flatMap((schedule) =>
        (schedule.exceptions ?? [])
          .filter(
            (change) =>
              change.cancelled && change.date >= from && change.date <= to,
          )
          .map((change) => ({
            key: `${schedule.id}:${change.date}`,
            activityId: activity.activityId,
            activityName: activity.activity.name,
            title: schedule.title,
            date: change.date,
          })),
      ),
    )
    .sort((a, b) => a.date.localeCompare(b.date));

  const inRange: ActivityHoliday[] = withRepeat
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

  return { markOf, cancelled, holidays: inRange };
}

export type ScheduleMarks = ReturnType<typeof useScheduleMarks>;
