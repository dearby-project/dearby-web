import type { ActivityBody, Schedule } from '@/entities/activity';

// 활동 폼의 일정(시안 ㉙-c · ㉙-c3 · ㉙-c4, 서버 docs/api/activity.md "일정"). 반복 · 건너뛸 날 · 장소는 서버에 아직 없다(서버 #118)

export type Phase = Schedule['phase'];

export const PHASE_NAMES: Record<Phase, string> = {
  SELECTION: '선발 과정',
  ACTIVITY: '활동 일정',
};

/** 폼의 일정 하나. key는 화면에서만 쓰는 구별 값이다(서버 id는 만들기에 보내지 않는다) */
export type ScheduleValue = {
  key: string;
  phase: Phase;
  title: string;
  allDay: boolean;
  /** 시작 날짜 yyyy-MM-dd와 시각 HH:mm(하루 종일이면 '') */
  date: string;
  time: string;
  /** 끝(없으면 date ''). 하루 종일이면 시각 '' */
  endDate: string;
  endTime: string;
};

let next = 0;
export const newKey = () => `s${++next}`;

export const blankSchedule = (phase: Phase): ScheduleValue => ({
  key: newKey(),
  phase,
  title: '',
  allDay: true,
  date: '',
  time: '',
  endDate: '',
  endTime: '',
});

/**
 * 서버 일정 → 폼 값(새 회차 복제). 글자 날짜만 있는 일정("12월 중")은 폼에서 고칠 수 없어 옮기지 않는다.
 * 상태 선택지(선발 결과 묻기)는 폼에 보이지 않아 옮기지 않는다
 */
export function scheduleValuesOf(schedules: Schedule[]): ScheduleValue[] {
  return schedules.flatMap((schedule) =>
    schedule.from
      ? [
          {
            key: newKey(),
            phase: schedule.phase,
            title: schedule.title,
            allDay: schedule.from.time === null,
            date: schedule.from.date,
            time: schedule.from.time ?? '',
            endDate: schedule.to?.date ?? '',
            endTime: schedule.to?.time ?? '',
          },
        ]
      : [],
  );
}

/** 정렬 키: 날짜 · 시각(하루 종일은 그날 맨 앞) */
const sortKey = (value: ScheduleValue) => `${value.date} ${value.time}`;

/** 묶음 안에서 날짜순(시안 "날짜순 자동 정렬"). 묶음 순서는 선발 과정 → 활동 일정 */
export const sortedSchedules = (values: ScheduleValue[]) =>
  [...values].sort(
    (a, b) =>
      (a.phase === b.phase ? 0 : a.phase === 'SELECTION' ? -1 : 1) ||
      sortKey(a).localeCompare(sortKey(b)),
  );

/** 일정 시트에서 막을 것(서버 규칙: 끝은 시작보다 앞설 수 없고, 끝이 있으면 두 시각은 둘 다 있거나 둘 다 없다). 없으면 null */
export function scheduleProblem(value: ScheduleValue): string | null {
  if (!value.title.trim()) return '이름을 넣어 주세요';
  if (!value.date) return '시작 날짜를 골라 주세요';
  if (!value.allDay && !value.time) return '시작 시각을 넣어 주세요';
  if (value.endDate) {
    if (!value.allDay && !value.endTime) return '끝 시각을 넣어 주세요';
    if (
      sortKey({ ...value, date: value.endDate, time: value.endTime }) <
      sortKey(value)
    )
      return '끝은 시작보다 앞설 수 없어요';
  }
  return null;
}

/** 서버 본문의 일정(날짜순, id 없이) */
export const schedulesBody = (
  values: ScheduleValue[],
): ActivityBody['schedules'] =>
  sortedSchedules(values).map((value) => ({
    phase: value.phase,
    title: value.title.trim(),
    from: { date: value.date, time: value.allDay ? null : value.time },
    to: value.endDate
      ? { date: value.endDate, time: value.allDay ? null : value.endTime }
      : null,
    dateLabel: null,
    statusOptions: [],
  }));

const WEEKDAYS = '일월화수목금토';

/** "11월 16일 (월)" */
const dayText = (date: string) => {
  const [year, month, day] = date.split('-').map(Number);
  const weekday =
    WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  return `${month}월 ${day}일 (${weekday})`;
};

/** 행의 날짜 줄: "11월 16일 (월) 20:00 ~ 22:00", 날이 다르면 끝 날짜도, 하루 종일이면 시각 없이 */
export function whenText(value: ScheduleValue) {
  const start = `${dayText(value.date)}${value.time ? ` ${value.time}` : ''}`;
  if (!value.endDate) return start;
  const endDay = value.endDate === value.date ? '' : dayText(value.endDate);
  const end = [endDay, value.endTime].filter(Boolean).join(' ');
  return end ? `${start} ~ ${end}` : start;
}

/** 날짜와 시각 한 칸: "11월 28일 (토) 23:59", 시각이 없으면 날짜만 */
const momentText = ({ date, time }: { date: string; time: string }) =>
  `${dayText(date)}${time ? ` ${time}` : ''}`;

/** 선발 과정 맨 위 모집 줄(#196): "11월 14일 (토) ~ 11월 28일 (토) 23:59", 한쪽만 있으면 "… 시작" · "… 마감", 없으면 '' */
export function recruitText(
  from: { date: string; time: string },
  to: { date: string; time: string },
) {
  if (from.date && to.date) return `${momentText(from)} ~ ${momentText(to)}`;
  if (to.date) return `${momentText(to)} 마감`;
  if (from.date) return `${momentText(from)} 시작`;
  return '';
}

/** 모집 시트에서 막을 것(서버 규칙: 마감은 시작보다 앞설 수 없다. 시각이 없으면 시작은 00:00, 마감은 23:59로 본다). 없으면 null */
export function recruitProblem(
  from: { date: string; time: string },
  to: { date: string; time: string },
) {
  if (
    from.date &&
    to.date &&
    `${to.date} ${to.time || '23:59'}` < `${from.date} ${from.time || '00:00'}`
  )
    return '마감은 시작보다 앞설 수 없어요';
  return null;
}
