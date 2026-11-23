import { coreSeconds, countdownText, dateText } from '@/shared/core';
import type { Moment } from '../model/activity';

// 서버의 날짜와 시각(서울 벽시계)을 "서울 벽시계 분"(UTC로 읽은 에포크 분) 정수로 세고 비교한다.
// 기기 시간대와 상관없이 같은 글자가 나오고, 서버의 모집 상태(분 단위)와 어긋나지 않는다.
const SEOUL_OFFSET_MS = 9 * 60 * 60 * 1000;
const pad = (n: number) => String(n).padStart(2, '0');

const ymd = (date: string) => date.split('-').map(Number);

/** 지금의 서울 벽시계 분 */
export const nowMinute = (ms: number) =>
  Math.floor((ms + SEOUL_OFFSET_MS) / 60_000);

const minuteOf = (date: string, time: string) => {
  const [y, m, d] = ymd(date);
  const [hh, mm] = time.split(':').map(Number);
  return Date.UTC(y, m - 1, d, hh, mm) / 60_000;
};

/**
 * 시각이 없는 마감은 그날 23:59, 시각이 없는 시작은 그날 00:00으로 본다
 * (서버의 모집 상태 규칙이자 시안의 표시 규칙. 서버 데이터는 시각 없음 그대로다)
 */
export type Fill = 'start' | 'end';
const FILL: Record<Fill, string> = { start: '00:00', end: '23:59' };

export const minuteAt = (moment: Moment, fill: Fill) =>
  minuteOf(moment.date, moment.time ?? FILL[fill]);

/** 'HH:mm' (시각이 없으면 채운 시각) */
export const timeOf = (moment: Moment, fill: Fill) => moment.time ?? FILL[fill];

/** 서울 날짜 키 'YYYY-MM-DD' */
export function dayKeyAt(minute: number) {
  const d = new Date(minute * 60_000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** 'M월 d일 (요일)'. 지금과 해가 다르면 앞에 'yyyy년'. 글자는 공용 코어가 정한다(dateText). 읽을 수 없는 날짜면 빈 글 */
export const dateOf = (moment: Moment, nowMin: number) =>
  dateText(moment.date, coreSeconds(nowMin)) ?? '';

/**
 * 날짜 묶음 소제목 글(계약 02 "내 활동 줄의 날짜 묶음"): 오늘이면 "오늘", 내일이면 "내일", 그 밖에는 "11월 25일 (수)"(해가 다르면 앞에 해).
 * day는 서울 날짜 `yyyy-MM-dd`. 읽을 수 없는 날짜면 빈 글
 */
export function dayTitle(day: string, nowMin: number) {
  if (day === dayKeyAt(nowMin)) return '오늘';
  if (day === dayKeyAt(nowMin + 24 * 60)) return '내일';
  return dateText(day, coreSeconds(nowMin)) ?? '';
}

/**
 * D-day 글자(시안 "24시간 이하라면 oo시 oo분 후"). 글자는 공용 코어가 정한다(countdownText): 24시간 넘게 남으면 `D-6`(서울 날짜 차),
 * 24시간 이하면 `4시간 19분 후`(분이 0이면 `4시간 후`), 1시간 미만이면 `35분 후`. 이미 지났으면 undefined.
 * target은 그 분이 끝날 때까지 유효한 마감이면 `minuteAt(…, 'end')`, 시작이면 `'start'`다
 */
export const ddayAt = (target: number, nowMin: number) =>
  countdownText(coreSeconds(nowMin), coreSeconds(target));

/** 이만큼(일)보다 많이 남으면 D-n 대신 날짜를 쓴다(2026-11-17 UI/UX 평가 반영) */
const FAR_DAYS = 14;

/** "D-n"의 n(일). D-n 꼴이 아니면(시간으로 센 글 등) undefined */
const daysOf = (dday: string) => {
  const days = /^D-(\d+)$/.exec(dday)?.[1];
  return days === undefined ? undefined : Number(days);
};

/** 14일을 넘게 남아 D-n 대신 날짜로 쓰는 남은 날 글인지 */
export const isFarDday = (dday: string) => (daysOf(dday) ?? 0) > FAR_DAYS;

/**
 * 남은 날 배지 글의 규칙(웹 · iOS · Android 같은 규칙, DECISIONS 2026-11-18): 늘 "D-n · 무엇"(무엇까지인지 없이 D-n만 두지 않는다).
 * 0일이면 "오늘 · 무엇", 14일 넘게 남으면 D-n 대신 날짜("12월 3일 (목) · 과제"). 시간으로 센 글("4시간 후")은 그대로 붙인다.
 * day는 날짜 글이다(없으면 14일이 넘어도 D-n으로 둔다). dday가 없으면(지났거나 모름) undefined
 */
export function ddayPhrase(
  dday: string | undefined,
  what: string,
  day: string | undefined,
) {
  if (!dday) return undefined;
  if (daysOf(dday) === 0) return `오늘 · ${what}`;
  if (isFarDday(dday) && day) return `${day} · ${what}`;
  return `${dday} · ${what}`;
}

/** 남은 날 글이 곧 닥친 것(D-n · 시간으로 센 글 · 오늘)이라 청록으로 강조할 만한지. 날짜 꼴(14일 넘게)이면 아니다 */
export const isNearPhrase = (phrase: string) =>
  /^(D-\d+ · |\d+(시간|분) |오늘 · )|^진행 중/.test(phrase);

/** 남은 날 배지 글(ddayPhrase)을 target 날짜로 만든다 */
export function ddayLabel(
  dday: string | undefined,
  what: string,
  target: Moment,
  nowMin: number,
) {
  return ddayPhrase(dday, what, dday ? dateOf(target, nowMin) : undefined);
}
