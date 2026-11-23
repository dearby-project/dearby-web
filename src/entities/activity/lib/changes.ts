import {
  isOnline,
  type OccurrenceChange,
  type Schedule,
} from '../model/activity';
import type { Holiday } from '../model/holidays';
import { joinParts, placeLine } from './detail';
import { dateOf } from './moment';

// 바뀐 일정(계약 02 "반복 일정" · "쉬는 날과 보강", 서버 docs/api/activity.md "쉬는 날과 회차 예외"):
// 반복 일정의 "이 일정만" 고친 회차 · 취소한 회차, 활동의 쉬는 날을 참가자에게 보일 줄로 만든다. 지나간 것은 넣지 않는다

/** 바뀐 일정 한 줄. kind로 배지를 고른다: 취소 · 바뀜 · 쉬는 날 */
export type ScheduleChange = {
  key: string;
  kind: 'CANCELLED' | 'CHANGED' | 'HOLIDAY';
  /** 줄 순서(그 날짜, 쉬는 날은 시작 날짜) */
  date: string;
  /** "12월 7일 (월)", 쉬는 날이 여러 날이면 "12월 24일 (목) ~ 12월 31일 (목)" */
  when: string;
  /** 일정 제목과 바뀐 것: "정규 세션 · 19:30 ~ 21:30 · 2층 세미나실", 쉬는 날은 이름(없으면 빈 글) */
  text: string;
};

const day = (date: string, nowMin: number) =>
  dateOf({ date, time: null }, nowMin);

/** 고친 회차의 바뀐 것: 제목(바꿨으면 새 제목), 시각, 장소, 접속 링크 */
function changedText(schedule: Schedule, change: OccurrenceChange) {
  const from = change.fromTime ?? schedule.from?.time ?? null;
  const to = change.toTime ?? schedule.to?.time ?? null;
  const time =
    (change.fromTime || change.toTime) && from
      ? to
        ? `${from} ~ ${to}`
        : from
      : null;
  return joinParts([
    change.title ?? schedule.title,
    time,
    change.place && (change.place.name ?? placeLine(change.place)),
    isOnline(change) && '접속 링크 바뀜',
  ]);
}

/** 반복 일정의 회차 예외 가운데 오늘(서울 yyyy-MM-dd)부터의 것 */
export function occurrenceChanges(
  schedules: Schedule[],
  today: string,
  nowMin: number,
): ScheduleChange[] {
  return schedules.flatMap((schedule) =>
    schedule.repeat
      ? (schedule.exceptions ?? [])
          .filter((change) => change.date >= today)
          .map((change): ScheduleChange => ({
            key: `${schedule.id}:${change.date}`,
            kind: change.cancelled ? 'CANCELLED' : 'CHANGED',
            date: change.date,
            when: day(change.date, nowMin),
            text: change.cancelled
              ? schedule.title
              : changedText(schedule, change),
          }))
      : [],
  );
}

/** 끝나지 않은 쉬는 날(끝 날짜가 오늘부터) */
export function holidayChanges(
  holidays: Holiday[],
  today: string,
  nowMin: number,
): ScheduleChange[] {
  return holidays
    .filter((holiday) => holiday.to >= today)
    .map((holiday) => ({
      key: `holiday:${holiday.id}`,
      kind: 'HOLIDAY',
      date: holiday.from,
      when:
        holiday.from === holiday.to
          ? day(holiday.from, nowMin)
          : `${day(holiday.from, nowMin)} ~ ${day(holiday.to, nowMin)}`,
      text: holiday.name ?? '',
    }));
}

/** 반복 일정이 하나라도 있는지(쉬는 날을 받을지) */
export const hasRepeat = (schedules: Schedule[]) =>
  schedules.some((schedule) => schedule.repeat);

/**
 * 활동 상세 · 시간표의 "바뀐 일정": 회차 예외와 쉬는 날을 날짜 순으로. 쉬는 날은 반복 일정이 있을 때만 넣는다
 * (반복이 아닌 일정은 쉬는 날과 겹쳐도 그대로라 참가자에게 바뀌는 것이 없다)
 */
export function scheduleChanges(
  schedules: Schedule[],
  holidays: Holiday[],
  today: string,
  nowMin: number,
): ScheduleChange[] {
  return [
    ...occurrenceChanges(schedules, today, nowMin),
    ...(hasRepeat(schedules) ? holidayChanges(holidays, today, nowMin) : []),
  ].sort((a, b) => a.date.localeCompare(b.date));
}

/** 배지 글 */
export const CHANGE_BADGE: Record<ScheduleChange['kind'], string> = {
  CANCELLED: '취소',
  CHANGED: '바뀜',
  HOLIDAY: '쉬는 날',
};
