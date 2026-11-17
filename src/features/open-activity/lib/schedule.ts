import { formatRepeat, type RepeatRule } from '@dearby/design-system';
import {
  calendarDateOf as dateOf,
  joinParts,
  repeatBody,
  repeatRuleOf,
  startsOnRule,
  textOf,
  type ActivityBody,
  type Place,
  type Schedule,
} from '@/entities/activity';
import { withScheme } from '@/shared/lib';

// 활동 폼의 일정(시안 ㉙-c · ㉙-c3 ~ c8, 서버 docs/api/activity.md "일정" · "반복", #118)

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
  /** 오프라인 장소 한 칸(활동 장소 칸과 같은 규칙: 이름 · 짧은 꼴로 보낸다). 없으면 '' */
  place: string;
  /** 온라인 링크(https만). 없으면 '' */
  onlineUrl: string;
  /** 반복(활동 일정에만). 안 함이면 null */
  repeat: RepeatRule | null;
  /** 활동 고치기에서만: 받은 일정(id · 상태 선택지 · 장소의 다른 칸 · 글자 날짜를 그대로 되돌려 보낸다). 새 일정은 없다 */
  origin?: Schedule;
  /** 활동 고치기에서만: 붙인 트랙의 key(저장된 트랙은 서버 id). 비면 모두의 일정(기본 일정) */
  targets?: string[];
  /** 활동 고치기에서만: 가리키는 선발 단계(선발 단계를 적은 활동의 선발 과정 일정) */
  stage?: { index: number; role: 'STEP' | 'ANNOUNCEMENT' } | null;
};

let next = 0;
export const newKey = () => `s${++next}`;

export const blankSchedule = (phase: Phase): ScheduleValue => ({
  key: newKey(),
  phase,
  title: '',
  // 시안 ㉙-c3은 하루 종일이 꺼진 채 시각이 보인다
  allDay: false,
  date: '',
  time: '',
  endDate: '',
  endTime: '',
  place: '',
  onlineUrl: '',
  repeat: null,
});

/**
 * 서버 일정 → 폼 값(새 회차 복제). 글자 날짜만 있는 일정("12월 중")은 폼에서 고칠 수 없어 옮기지 않는다.
 * 상태 선택지(선발 결과 묻기)는 폼에 보이지 않아 옮기지 않는다. 장소 · 링크 · 반복은 옮기고 펼친 회차는 버린다(응답 전용)
 */
export function scheduleValuesOf(schedules: Schedule[]): ScheduleValue[] {
  return schedules.flatMap((schedule) =>
    schedule.from ? [scheduleValueOf(schedule)] : [],
  );
}

/** 장소 칸의 글(짧은 꼴, 없으면 이름) */
export const placeTextOf = (place: Partial<Place> | null | undefined) =>
  place?.short ?? place?.name ?? '';

/** 서버 일정 하나 → 폼 값. 글자 날짜만 있는 일정은 date가 ''다(활동 고치기는 그대로 되돌려 보낸다) */
export const scheduleValueOf = (schedule: Schedule): ScheduleValue => ({
  key: newKey(),
  phase: schedule.phase,
  title: schedule.title,
  allDay: (schedule.from?.time ?? null) === null,
  date: schedule.from?.date ?? '',
  time: schedule.from?.time ?? '',
  endDate: schedule.to?.date ?? '',
  endTime: schedule.to?.time ?? '',
  place: placeTextOf(schedule.place),
  onlineUrl: schedule.onlineUrl ?? '',
  repeat: schedule.repeat && repeatRuleOf(schedule.repeat),
});

/** 견줄 열쇠: 시각을 모르는 시작은 그날 00:00, 끝은 23:59(서버의 정렬 · 활동 기간 계산과 같다) */
const at = (date: string, time: string, fill = '00:00') =>
  `${date} ${time || fill}`;

/** 묶음 안에서 날짜순(시안 "날짜순 자동 정렬"). 묶음 순서는 선발 과정 → 활동 일정 */
export const sortedSchedules = (values: ScheduleValue[]) =>
  [...values].sort(
    (a, b) =>
      (a.phase === b.phase ? 0 : a.phase === 'SELECTION' ? -1 : 1) ||
      // 글자 날짜만 있는 일정(활동 고치기에서 받은 것)은 묶음 끝에
      at(a.date || '9999', a.time).localeCompare(at(b.date || '9999', b.time)),
  );

/** 온라인 링크를 보낼 꼴(스킴이 없으면 https://를 붙인다). 비면 '' */
export const onlineUrlOf = (value: ScheduleValue) =>
  withScheme(value.onlineUrl.trim());

/**
 * 일정 시트에서 막을 것(서버 규칙: 끝은 시작보다 앞설 수 없고, 끝이 있으면 두 시각은 둘 다 있거나 둘 다 없다,
 * 온라인 링크는 https만, 반복은 시작 날짜가 첫 회차여야 한다). 없으면 null
 */
export function scheduleProblem(value: ScheduleValue): string | null {
  if (!value.title.trim()) return '이름을 넣어 주세요';
  if (!value.date) return '시작 날짜를 골라 주세요';
  if (!value.allDay && !value.time) return '시작 시각을 넣어 주세요';
  if (value.endDate) {
    if (!value.allDay && !value.endTime) return '끝 시각을 넣어 주세요';
    if (at(value.endDate, value.endTime, '23:59') < at(value.date, value.time))
      return '끝은 시작보다 앞설 수 없어요';
  }
  const url = onlineUrlOf(value);
  if (url && !url.startsWith('https://'))
    return '온라인 링크는 https:// 주소만 넣을 수 있어요';
  const { repeat } = value;
  if (repeat?.end.type === 'until' && textOf(repeat.end.date) < value.date)
    return '반복 종료는 시작 날짜와 같거나 뒤여야 해요';
  if (repeat?.skipDates.some((d) => textOf(d) < value.date))
    return '건너뛸 날은 시작 날짜와 같거나 뒤여야 해요';
  if (repeat && !startsOnRule(repeat, dateOf(value.date) as Date))
    return '시작 날짜가 반복하는 날이 아니에요. 시작 날짜나 반복을 바꿔 주세요';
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
    place: value.place.trim()
      ? { name: value.place.trim(), short: value.place.trim() }
      : null,
    onlineUrl: onlineUrlOf(value) || null,
    // 반복은 활동 일정에만(선발 과정에 보내면 서버 400)
    repeat:
      value.phase === 'ACTIVITY' && value.repeat
        ? repeatBody(value.repeat)
        : null,
  }));

const WEEKDAYS = '일월화수목금토';

/** "11월 16일 (월)" */
const dayText = (date: string) => {
  const [year, month, day] = date.split('-').map(Number);
  const weekday =
    WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  return `${month}월 ${day}일 (${weekday})`;
};

/**
 * 행의 날짜 줄: "11월 16일 (월) 20:00 ~ 22:00", 날이 다르면 끝 날짜도, 하루 종일이면 시각 없이.
 * 반복이면 앞에 반복 요약("매주 월·목 · "), 뒤에 장소 · 온라인
 */
export function whenText(value: ScheduleValue) {
  if (!value.date)
    return joinParts([value.origin?.dateLabel ?? '날짜 미정', value.place]);
  const start = `${dayText(value.date)}${value.time ? ` ${value.time}` : ''}`;
  const endDay =
    value.endDate && value.endDate !== value.date ? dayText(value.endDate) : '';
  const end = value.endDate
    ? [endDay, value.endTime].filter(Boolean).join(' ')
    : '';
  const when = end ? `${start} ~ ${end}` : start;
  const repeat =
    value.phase === 'ACTIVITY' && value.repeat
      ? formatRepeat(value.repeat, dateOf(value.date) as Date)
      : '';
  return joinParts([
    repeat,
    when,
    value.place.trim(),
    value.onlineUrl.trim() && '온라인',
  ]);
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

/**
 * 활동 기간 읽기 전용 줄(#196): 날짜 있는 활동 일정만 보고, 시작은 가장 이른 시작(반복은 첫 회차),
 * 끝은 반복이 하나도 없을 때만 가장 늦은 끝(끝 없는 일정은 그 시작). 반복이 있으면 "… 시작"만 보이고
 * 저장한 뒤 상세는 서버가 정한 기간을 보인다(서버가 회차를 펼쳐 정한다). 활동 일정이 없으면 ''
 */
export function periodText(values: ScheduleValue[]) {
  const doing = values.filter((v) => v.phase === 'ACTIVITY' && v.date);
  if (doing.length === 0) return '';
  const first = doing.reduce((a, b) =>
    at(b.date, b.time) < at(a.date, a.time) ? b : a,
  );
  const start = momentText({ date: first.date, time: first.time });
  if (doing.some((v) => v.repeat)) return `${start} 시작`;
  const endOf = (v: ScheduleValue) =>
    v.endDate
      ? { date: v.endDate, time: v.endTime }
      : { date: v.date, time: v.time };
  const last = doing
    .map(endOf)
    .reduce((a, b) =>
      at(b.date, b.time, '23:59') > at(a.date, a.time, '23:59') ? b : a,
    );
  return `${start} ~ ${momentText(last)}`;
}
