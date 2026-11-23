import {
  isOnline,
  type Moment,
  type OccurrenceChange,
  type Place,
  type Schedule,
  type ScheduleRepeat,
  type ServerWeekday,
} from '../model/activity';
import type { Holiday } from '../model/holidays';

// 일정을 달력 · 주간 격자에 놓을 회차로 펼친다(계약 02 "활동의 시간표"의 프로그램 보기, 서버 docs/api/activity.md "반복" · "쉬는 날과 회차 예외").
// 서버의 펼친 회차(occurrences)는 오늘부터 92일뿐이라 지난 달 · 먼 달도 그리려고 규칙을 화면이 펼친다. 서버 규칙을 그대로 따른다:
// 시작 날짜가 첫 회차, 주는 일요일부터, 없는 날은 건너뜀, count는 건너뛸 날 · 쉬는 날을 빼기 전에 센다, 쉬는 날에는 반복 회차가 없다.
// "이 일정만" 고친 회차는 바뀐 시각 · 제목 · 장소로, 취소한 회차는 지우지 않고 취소로 표시한다(계약 "취소된 일정은 지우지 않고 취소됐다고 표시")

/** 펼친 회차 하나 */
export type ScheduleOccurrence = {
  key: string;
  scheduleId: string;
  title: string;
  /** 회차의 시작 날짜(yyyy-MM-dd) */
  date: string;
  from: Moment;
  to: Moment | null;
  place: Place | null;
  /** 접속 링크(볼 수 있는 사람에게만, 없으면 null) */
  onlineUrl: string | null;
  /** 온라인인지(링크를 볼 수 없어도 true, isOnline) */
  online: boolean;
  /** 반복 일정의 회차인지 */
  repeating: boolean;
  /** "이 일정만" 고친 회차 */
  changed: boolean;
  /** "이 일정만" 취소한 회차 */
  cancelled: boolean;
  /** 보강으로 표시한 일정 */
  makeup: boolean;
};

const DAY = 86_400_000;
const WEEKDAYS: ServerWeekday[] = [
  'SUNDAY',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
];

const utc = (date: string) => Date.parse(`${date}T00:00:00Z`);
const text = (ms: number) => new Date(ms).toISOString().slice(0, 10);
/** 날짜 글에 n일을 더한다 */
export const plusDays = (date: string, n: number) => text(utc(date) + n * DAY);
const daysBetween = (a: string, b: string) =>
  Math.round((utc(b) - utc(a)) / DAY);
const parts = (date: string) => {
  const d = new Date(utc(date));
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    weekday: d.getUTCDay(),
  };
};
const lastDay = (year: number, month: number) =>
  new Date(Date.UTC(year, month, 0)).getUTCDate();

/** 그달의 n째 그 요일인지(n은 1~4, -1은 마지막) */
function isNth(date: string, nth: number, weekday: number) {
  const { year, month, day, weekday: w } = parts(date);
  if (w !== weekday) return false;
  if (nth === -1) return day + 7 > lastDay(year, month);
  return Math.ceil(day / 7) === nth;
}

/** 매월 · 매년의 날이 맞는지: 날짜(day) 또는 n째 주 요일, 없으면 시작 날짜의 날 */
function onMonthlyDay(date: string, repeat: ScheduleRepeat, start: string) {
  const { monthly } = repeat;
  if (monthly && monthly.day == null && monthly.nth != null)
    return isNth(
      date,
      monthly.nth,
      WEEKDAYS.indexOf(monthly.weekday ?? WEEKDAYS[parts(start).weekday]),
    );
  return parts(date).day === (monthly?.day ?? parts(start).day);
}

/** 규칙의 회차인 날인지(건너뛸 날 · 끝 · 쉬는 날은 따로 본다) */
function onRule(date: string, repeat: ScheduleRepeat, start: string) {
  const interval = Math.max(1, repeat.interval);
  const a = parts(start);
  const b = parts(date);
  switch (repeat.frequency) {
    case 'DAILY':
      return daysBetween(start, date) % interval === 0;
    case 'WEEKLY': {
      const days = repeat.weekdays?.length
        ? repeat.weekdays
        : [WEEKDAYS[a.weekday]];
      if (!days.includes(WEEKDAYS[b.weekday])) return false;
      // 주는 일요일부터 센다(WKST=SU)
      const weeks = Math.floor(
        daysBetween(plusDays(start, -a.weekday), plusDays(date, -b.weekday)) /
          7,
      );
      return weeks % interval === 0;
    }
    case 'MONTHLY': {
      const months = (b.year - a.year) * 12 + (b.month - a.month);
      return months % interval === 0 && onMonthlyDay(date, repeat, start);
    }
    case 'YEARLY': {
      if ((b.year - a.year) % interval !== 0) return false;
      if (b.month !== (repeat.month ?? a.month)) return false;
      return onMonthlyDay(date, repeat, start);
    }
  }
}

const inHoliday = (date: string, holidays: Holiday[]) =>
  holidays.some((holiday) => date >= holiday.from && date <= holiday.to);

/** 펼칠 때 한 일정에서 보는 날의 한도(끝이 없는 매일 반복이 몇 해 전에 시작했어도 멈춘다) */
const SCAN_LIMIT = 3660;

/** 반복 일정의 회차 날짜들(from ~ to 사이, 그날 포함) */
function repeatDates(
  schedule: Schedule & { repeat: ScheduleRepeat; from: Moment },
  from: string,
  to: string,
  holidays: Holiday[],
) {
  const { repeat } = schedule;
  const start = schedule.from.date;
  const end = repeat.until && repeat.until < to ? repeat.until : to;
  const skip = new Set(repeat.skipDates);
  const out: string[] = [];
  let counted = 0;
  // count가 있으면 첫 회차부터 세야 하고, 없으면 보이는 범위에서 시작해도 된다
  let day = repeat.count === null && start < from ? from : start;
  for (let i = 0; day <= end && i < SCAN_LIMIT; i++, day = plusDays(day, 1)) {
    if (day < start || !onRule(day, repeat, start)) continue;
    counted += 1;
    if (repeat.count !== null && counted > repeat.count) break;
    if (day < from || skip.has(day) || inHoliday(day, holidays)) continue;
    out.push(day);
  }
  return out;
}

/** 일정 하나를 from ~ to(서울 날짜, 그날 포함)에 걸친 회차로 */
function expand(
  schedule: Schedule,
  from: string,
  to: string,
  holidays: Holiday[],
): ScheduleOccurrence[] {
  if (!schedule.from) return [];
  const start = schedule.from;
  const length = schedule.to ? daysBetween(start.date, schedule.to.date) : 0;
  const base = {
    scheduleId: schedule.id,
    title: schedule.title,
    place: schedule.place,
    onlineUrl: schedule.onlineUrl,
    online: isOnline(schedule),
    makeup: schedule.makeup ?? false,
  };
  if (!schedule.repeat) {
    const last = schedule.to?.date ?? start.date;
    if (last < from || start.date > to) return [];
    return [
      {
        ...base,
        key: `${schedule.id}:${start.date}`,
        date: start.date,
        from: start,
        to: schedule.to,
        repeating: false,
        changed: false,
        cancelled: false,
      },
    ];
  }
  const changes = new Map<string, OccurrenceChange>(
    (schedule.exceptions ?? []).map((change) => [change.date, change]),
  );
  return repeatDates(
    { ...schedule, repeat: schedule.repeat, from: start },
    // 여러 날에 걸친 회차가 범위 앞에서 시작해 걸치는 것도 넣는다
    plusDays(from, -length),
    to,
    holidays,
  ).map((date) => {
    const change = changes.get(date);
    return {
      ...base,
      key: `${schedule.id}:${date}`,
      title: change?.title ?? schedule.title,
      date,
      from: { date, time: change?.fromTime ?? start.time },
      to: schedule.to
        ? {
            date: plusDays(date, length),
            time: change?.toTime ?? schedule.to.time,
          }
        : null,
      place: change?.place ?? schedule.place,
      onlineUrl: change?.onlineUrl ?? schedule.onlineUrl,
      online: (change ? isOnline(change) : false) || isOnline(schedule),
      repeating: true,
      changed: Boolean(change && !change.cancelled),
      cancelled: change?.cancelled ?? false,
    };
  });
}

/** 일정들을 from ~ to에 걸친 회차로 펼쳐 시작 순으로 */
export function occurrencesIn(
  schedules: Schedule[],
  holidays: Holiday[],
  from: string,
  to: string,
): ScheduleOccurrence[] {
  return schedules
    .flatMap((schedule) => expand(schedule, from, to, holidays))
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        (a.from.time ?? '').localeCompare(b.from.time ?? ''),
    );
}

/** 회차가 걸친 날들(from ~ to 안만) */
export function occurrenceDays(
  occurrence: { from: Moment | null; to: Moment | null },
  from: string,
  to: string,
) {
  const start = occurrence.from?.date ?? from;
  const end = occurrence.to?.date ?? start;
  const days: string[] = [];
  for (let day = start; day <= end && days.length < 62; day = plusDays(day, 1))
    if (day >= from && day <= to) days.push(day);
  return days;
}

/**
 * 달력이 먼저 보일 달(계약 "프로그램이 진행 중이면 이번 달, 아니면 시작하는 달"): 오늘이 첫 회차와 마지막 회차 사이면 이번 달,
 * 아직 시작 전이면 첫 날짜의 달, 끝났으면 마지막 날짜의 달. 날짜 있는 일정이 없으면 이번 달(yyyy-MM-01)
 */
export function firstMonth(schedules: Schedule[], today: string) {
  const dates = schedules.flatMap((schedule) =>
    schedule.from
      ? [
          schedule.from.date,
          schedule.repeat?.until ??
            (schedule.repeat ? '9999-12-31' : schedule.to?.date) ??
            schedule.from.date,
        ]
      : [],
  );
  const month = (date: string) => `${date.slice(0, 7)}-01`;
  if (dates.length === 0) return month(today);
  const first = dates.reduce((a, b) => (a < b ? a : b));
  const last = dates.reduce((a, b) => (a > b ? a : b));
  if (today < first) return month(first);
  if (today > last) return month(last);
  return month(today);
}
