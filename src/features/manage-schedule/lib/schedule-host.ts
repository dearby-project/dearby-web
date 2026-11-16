import type {
  ActivityRecord,
  Holiday,
  Moment,
  Schedule,
} from '@/entities/activity';
import { dateText } from '@/entities/timetable';

// 호스트의 일정 바꾸기 화면에 쓰는 순수 함수(docs/api/activity.md "쉬는 날과 회차 예외")

/** 활동 일정 하나와 화면에 보일 이름(구분 항목의 일정이면 "서울 · 정규 세션") */
export type HostSchedule = { schedule: Schedule; label: string };

/**
 * 날짜가 있는 활동 일정(phase ACTIVITY): 기본 일정, 이어서 구분 항목이 대신하는 일정(같은 id는 한 번). 선발 일정은 반복 · 보강이 없다
 */
export function hostSchedules(activity: ActivityRecord): HostSchedule[] {
  const seen = new Set<string>();
  const keep = (schedule: Schedule) =>
    schedule.phase === 'ACTIVITY' &&
    schedule.from !== null &&
    !seen.has(schedule.id) &&
    seen.add(schedule.id);
  return [
    ...activity.schedules
      .filter(keep)
      .map((schedule) => ({ schedule, label: schedule.title })),
    ...activity.trackGroups.flatMap((group) =>
      group.tracks.flatMap((track) =>
        track.overrides.schedules.filter(keep).map((schedule) => ({
          schedule: schedule as Schedule,
          label: `${track.name} · ${schedule.title}`,
        })),
      ),
    ),
  ];
}

/** 회차 한 줄: 원래 시작 날짜(예외의 열쇠), 지금 시각, 고쳤는지 · 취소했는지, 보일 제목 */
export type OccurrenceRow = {
  date: string;
  from: Moment;
  to: Moment | null;
  changed: boolean;
  cancelled: boolean;
  title: string;
};

/**
 * 반복 일정의 앞으로의 회차(서버가 펼친 occurrences, 오늘부터 92일)에 오늘부터의 취소한 회차를 끼워 날짜 순으로.
 * 쉬는 날의 회차는 서버가 빼고 준다
 */
export function occurrenceRows(
  schedule: Schedule,
  today: string,
): OccurrenceRow[] {
  const occurrences: OccurrenceRow[] = (schedule.occurrences ?? []).flatMap(
    (occurrence) =>
      occurrence.from
        ? [
            {
              date: occurrence.from.date,
              from: occurrence.from,
              to: occurrence.to,
              changed: occurrence.changed === true,
              cancelled: false,
              title: occurrence.title ?? schedule.title,
            },
          ]
        : [],
  );
  const last = occurrences.at(-1)?.date;
  const cancelled: OccurrenceRow[] = (schedule.exceptions ?? [])
    .filter(
      (change) =>
        change.cancelled &&
        change.date >= today &&
        (last === undefined || change.date <= last),
    )
    .map((change) => ({
      date: change.date,
      from: { date: change.date, time: schedule.from?.time ?? null },
      to: schedule.to ? { date: change.date, time: schedule.to.time } : null,
      changed: false,
      cancelled: true,
      title: schedule.title,
    }));
  return [...occurrences, ...cancelled].sort((a, b) =>
    a.date.localeCompare(b.date),
  );
}

/** 회차의 시각 글: "19:00 ~ 21:00", 하루 종일이면 빈 글 */
export const timeText = ({ from, to }: Pick<OccurrenceRow, 'from' | 'to'>) =>
  from.time ? (to?.time ? `${from.time} ~ ${to.time}` : from.time) : '';

/** 쉬는 날의 날짜 글: "12월 24일 (목)", 기간이면 "12월 24일 (목) ~ 12월 31일 (목)" */
export const holidayDates = ({ from, to }: Pick<Holiday, 'from' | 'to'>) =>
  from === to ? dateText(from) : `${dateText(from)} ~ ${dateText(to)}`;

/** "이 일정부터" 나눌 수 있는지: 첫 회차 뒤의 회차여야 한다(서버 400 date) */
export const canSplitAt = (schedule: Schedule, date: string) =>
  schedule.from !== null && date > schedule.from.date;
