import {
  nthOf,
  WEEKDAYS,
  weekdayOf,
  type RepeatMonthly,
  type RepeatRule,
  type Weekday,
} from '@dearby/design-system';
import type { ScheduleRepeat, ServerWeekday } from '../model/activity';
import { dateOf, textOf } from './date-text';

// 반복 규칙: 디자인 시스템 RepeatRule(RepeatField · RepeatCustom · SkipDates의 값) ↔ 서버 계약(docs/api/activity.md "반복").
// 서버는 열거 값이 대문자이고 마지막 주가 -1, 반복 종료가 until · count 두 칸, 날짜가 yyyy-MM-dd다

const SERVER_WEEKDAY: Record<Weekday, ServerWeekday> = {
  sun: 'SUNDAY',
  mon: 'MONDAY',
  tue: 'TUESDAY',
  wed: 'WEDNESDAY',
  thu: 'THURSDAY',
  fri: 'FRIDAY',
  sat: 'SATURDAY',
};

const weekdayOfServer = (weekday: ServerWeekday): Weekday =>
  WEEKDAYS.find((w) => SERVER_WEEKDAY[w] === weekday) ?? 'sun';

const day = (text: string) => dateOf(text) as Date;

/** 폼의 규칙 → 서버 본문. 비운 요일 · 날 · 달은 null(시작 날짜를 따른다) */
export function repeatBody(rule: RepeatRule): ScheduleRepeat {
  const { monthly } = rule;
  return {
    frequency: rule.frequency.toUpperCase() as ScheduleRepeat['frequency'],
    interval: rule.interval,
    // 서버는 요일을 null 없는 목록으로 받는다(비우면 시작 날짜의 요일, null이면 읽을 수 없는 본문 400)
    weekdays: rule.weekdays?.map((w) => SERVER_WEEKDAY[w]) ?? [],
    monthly: !monthly
      ? null
      : monthly.by === 'day'
        ? { day: monthly.day }
        : {
            nth: monthly.nth === 'last' ? -1 : monthly.nth,
            weekday: SERVER_WEEKDAY[monthly.weekday],
          },
    month: rule.month ?? null,
    until: rule.end.type === 'until' ? textOf(rule.end.date) : null,
    count: rule.end.type === 'count' ? rule.end.count : null,
    skipDates: rule.skipDates.map(textOf),
  };
}

/** 서버의 규칙 → 폼의 규칙(새 회차 복제) */
export function repeatRuleOf(repeat: ScheduleRepeat): RepeatRule {
  const { monthly } = repeat;
  return {
    frequency: repeat.frequency.toLowerCase() as RepeatRule['frequency'],
    interval: repeat.interval,
    ...(repeat.weekdays?.length && {
      weekdays: repeat.weekdays.map(weekdayOfServer),
    }),
    ...(monthly && {
      monthly: (monthly.day != null
        ? { by: 'day', day: monthly.day }
        : {
            by: 'weekday',
            nth: monthly.nth === -1 ? 'last' : monthly.nth,
            weekday: weekdayOfServer(monthly.weekday ?? 'SUNDAY'),
          }) as RepeatMonthly,
    }),
    ...(repeat.month !== null && { month: repeat.month }),
    end: repeat.until
      ? { type: 'until', date: day(repeat.until) }
      : repeat.count !== null
        ? { type: 'count', count: repeat.count }
        : { type: 'never' },
    skipDates: repeat.skipDates.map(day),
  };
}

/**
 * 시작 날짜가 규칙의 첫 회차인지(서버는 아니면 400). 비운 칸은 시작 날짜를 따르므로 늘 맞고,
 * 사용자 지정으로 고른 요일 · 날 · 달만 어긋날 수 있다. 마지막 주는 그달의 마지막 그 요일(7일 뒤가 다음 달)이다
 */
export function startsOnRule(rule: RepeatRule, start: Date) {
  if (rule.frequency === 'weekly')
    return !rule.weekdays || rule.weekdays.includes(weekdayOf(start));
  if (rule.frequency === 'daily') return true;
  if (rule.month !== undefined && rule.month !== start.getMonth() + 1)
    return false;
  const { monthly } = rule;
  if (!monthly) return true;
  if (monthly.by === 'day') return monthly.day === start.getDate();
  if (monthly.weekday !== weekdayOf(start)) return false;
  if (monthly.nth !== 'last') return nthOf(start) === monthly.nth;
  const next = new Date(start);
  next.setDate(start.getDate() + 7);
  return next.getMonth() !== start.getMonth();
}
