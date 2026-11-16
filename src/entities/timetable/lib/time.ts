import type { Moment, Place } from '@/entities/activity';
import type {
  DayTime,
  MineEntry,
  TimetableItem,
  TimetableSection,
} from '../model/types';

// 시간표의 시각 · 글자(순수 함수)

/** "HH:mm" → 그날의 분 */
export const minuteOfTime = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

/** 전체 시간의 시작부터 센 분(며칠째 포함) */
export const minuteOf = (at: DayTime) => at.day * 1440 + minuteOfTime(at.time);

/** "10:00 ~ 11:00". 끝이 다음 날이면 "22:00 ~ 다음 날 06:00" */
export const rangeText = (start: DayTime, end: DayTime) =>
  `${start.time} ~ ${end.day > start.day ? '다음 날 ' : ''}${end.time}`;

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

/** "11월 19일 (목)". yyyy-MM-dd를 서울 날짜로 읽는다 */
export function dateText(date: string) {
  const [y, m, d] = date.split('-').map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${m}월 ${d}일 (${WEEKDAYS[weekday]})`;
}

/** 전체 시간 글: "11월 19일 (목) 10:00 ~ 18:00", 여러 날이면 "11월 19일 (목) 10:00 ~ 11월 20일 (금) 18:00" */
export function spanText(from: Moment | null, to: Moment | null) {
  if (!from) return '';
  const start = `${dateText(from.date)}${from.time ? ` ${from.time}` : ''}`;
  if (!to) return start;
  if (to.date === from.date) return to.time ? `${start} ~ ${to.time}` : start;
  return `${start} ~ ${dateText(to.date)}${to.time ? ` ${to.time}` : ''}`;
}

/** 장소의 짧은 글(이름, 없으면 짧은 꼴) */
export const placeText = (place: Place | null) =>
  place?.name ?? place?.short ?? null;

/** 서울 오늘(yyyy-MM-dd) */
export const seoulToday = (now = Date.now()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(now);

/** yyyy-MM-dd에 날을 더한다 */
export function addDays(date: string, days: number) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** 그 날짜가 든 주의 월요일 */
export function mondayOf(date: string) {
  const [y, m, d] = date.split('-').map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return addDays(date, -((weekday + 6) % 7));
}

/** 한 장(격자 · 목록에서 한 번에 보는 하루): 전체 시간 하나의 며칠째 */
export type TimetablePage = {
  key: string;
  section: TimetableSection;
  day: number;
  /** 날짜를 알면 그날(yyyy-MM-dd) */
  date: string | null;
  items: TimetableItem[];
};

/** 전체 시간마다, 그 안의 날마다 한 장으로 나눈다(여러 날이면 날짜별로, 계약 "여러 날이면 날짜별로 나눕니다") */
export function pagesOf(sections: TimetableSection[]): TimetablePage[] {
  return sections.flatMap((section, index) => {
    const days = [...new Set(section.items.map((item) => item.start.day))].sort(
      (a, b) => a - b,
    );
    return days.map((day) => {
      const items = section.items.filter((item) => item.start.day === day);
      return {
        key: `${section.scheduleId ?? `s${index}`}:${day}`,
        section,
        day,
        date: items.find((item) => item.startAt)?.startAt?.date ?? null,
        items,
      };
    });
  });
}

/** 장의 이름: 일정 제목(있으면) · 날짜(모르면 "n일째") */
export function pageLabel(page: TimetablePage) {
  const day = page.date ? dateText(page.date) : `${page.day + 1}일째`;
  return page.section.title ? `${page.section.title} · ${day}` : day;
}

/** 내 일정 줄의 시각 글 */
export const entryRange = (entry: MineEntry) =>
  rangeText(entry.start, entry.end);
