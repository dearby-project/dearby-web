// 시간대가 붙은 ISO 시각의 날짜 · 시각 표기. 맞춤 대기열의 예시 데이터가 쓴다(홈과 활동 상세는 서버의 날짜 · 시각이라 moment.ts).
// 시안 날짜 규칙에 맞춰 한국 시각으로 읽는다:
// 기기 시간대와 상관없이 같은 글자가 나와 서버가 그린 것과 브라우저가 그린 것이 어긋나지 않는다.
const KST_OFFSET = 9 * 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;
const WEEKDAYS = '일월화수목금토';
const pad = (n: number) => String(n).padStart(2, '0');

/** 한국 시각으로 옮긴 Date(UTC 접근자로 읽는다) */
const kst = (iso: string) => new Date(new Date(iso).getTime() + KST_OFFSET);

/** 한국 날짜 키 'YYYY-MM-DD'(같은 날 묶기 · 정렬) */
function dayKeyOf(iso: string) {
  return kst(iso).toISOString().slice(0, 10);
}

/** 날짜 키의 그날 0시(기기 시간대). 디자인 시스템 DateHeader에 넘긴다 */
export function dayOf(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** 'HH:mm' */
export function timeOf(iso: string) {
  const d = kst(iso);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

/** 'M월 d일 (요일)'. 기준 시각과 해가 다르면 앞에 'yyyy년' */
export function dateOf(iso: string, now: string) {
  const d = kst(iso);
  const text = `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (${WEEKDAYS[d.getUTCDay()]})`;
  return d.getUTCFullYear() === kst(now).getUTCFullYear()
    ? text
    : `${d.getUTCFullYear()}년 ${text}`;
}

/** 남은 날 수(한국 날짜 기준). 오늘이면 0 */
function daysUntil(iso: string, now: string) {
  const day = (value: string) => Date.parse(`${dayKeyOf(value)}T00:00:00Z`);
  return Math.round((day(iso) - day(now)) / DAY);
}

/**
 * D-day 글자(시안 2026-11-03 "24시간 이하라면 oo시 oo분 후"): 24시간 넘게 남으면 `D-6`,
 * 24시간 이하면 `4시간 19분 후`, 1시간 미만이면 `35분 후`, 이미 지났으면 `진행 중`.
 */
export function ddayOf(iso: string, now: string) {
  const left = new Date(iso).getTime() - new Date(now).getTime();
  if (left <= 0) return '진행 중';
  if (left > DAY) return `D-${daysUntil(iso, now)}`;
  const minutes = Math.floor(left / 60000);
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${hours}시간 ${minutes % 60}분 후` : `${minutes}분 후`;
}
