'use client';

import { Button, cn, Text } from '@dearby/design-system';
import {
  plusDays,
  type Holiday,
  type ScheduleOccurrence,
} from '@/entities/activity';

/** 칸 안에 그리는 막대의 종류: 일정 · 바뀜 · 보강 · 취소 · 과제 마감 */
type Tone = 'event' | 'marked' | 'cancelled' | 'deadline';

/** 달력에 그리는 막대 하나(여러 날 일정은 from ~ to로 이어진다) */
type Bar = { key: string; from: string; to: string; title: string; tone: Tone };

/** 과제 마감 하나(달력에 일정과 다른 모양으로) */
export type MonthDeadline = {
  key: string;
  date: string;
  title: string;
  time: string | null;
};

/** 칸마다 그리는 막대 줄 수(넘치면 "+n"), 막대 높이 · 줄 높이, 날짜 숫자 줄 높이, "+n" 줄 높이 */
const LANES = 3;
const BAR = 18;
const LANE = 20;
const HEAD = 28;
const MORE = 14;
const WEEKDAYS = '일월화수목금토';

const TONE: Record<Tone, string> = {
  event: 'bg-primary text-primary-foreground',
  marked: 'bg-amber text-primary-foreground dark:text-background',
  cancelled:
    'bg-destructive text-primary-foreground line-through decoration-1 dark:text-background',
  deadline: 'bg-foreground text-background',
};

const utc = (date: string) => Date.parse(`${date}T00:00:00Z`);
const weekdayOf = (date: string) => new Date(utc(date)).getUTCDay();
const monthEndOf = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
};

/** 그 달이 걸친 주들(일요일부터 토요일까지 7일씩, 앞뒤 달의 날 포함) */
function weeksOf(month: string) {
  const start = plusDays(month, -weekdayOf(month));
  const end = monthEndOf(month);
  const last = plusDays(end, 6 - weekdayOf(end));
  const weeks: string[][] = [];
  for (let day = start; day <= last; day = plusDays(day, 7))
    weeks.push(Array.from({ length: 7 }, (_, index) => plusDays(day, index)));
  return weeks;
}

/** 한 주 안에서 막대를 줄(lane)에 놓는다: 먼저 시작하고 긴 것이 위. 줄마다 앞 막대가 끝난 다음 칸부터 다시 쓴다 */
function lanesOf(week: string[], bars: Bar[]) {
  const segments = bars
    .filter((bar) => bar.to >= week[0] && bar.from <= week[6])
    .map((bar) => {
      const first = Math.max(
        0,
        week.indexOf(bar.from < week[0] ? week[0] : bar.from),
      );
      const lastDay = bar.to > week[6] ? week[6] : bar.to;
      return {
        bar,
        first,
        last: week.indexOf(lastDay),
        clippedStart: bar.from < week[0],
        clippedEnd: bar.to > week[6],
        lane: 0,
      };
    })
    .sort(
      (a, b) =>
        a.first - b.first ||
        b.last - b.first - (a.last - a.first) ||
        a.bar.key.localeCompare(b.bar.key),
    );
  const ends: number[] = [];
  for (const segment of segments) {
    const free = ends.findIndex((end) => end < segment.first);
    segment.lane = free === -1 ? ends.length : free;
    ends[segment.lane] = segment.last;
  }
  return segments;
}

/**
 * 달력 보기(구글 캘린더 월 보기, 2026-11-17 사용자 결정): 칸마다 얇은 구분선, 날짜 숫자는 칸 위쪽(오늘은 청록 원, 고른 날은 민트 원),
 * 칸 안에 일정 막대(둥근 4, 높이 18, 제목 12px 한 줄 말줄임). 일정 청록 · 바뀜 · 보강 호박 · 취소 빨강 취소선 · 과제 마감 짙은 색,
 * 쉬는 날은 칸 바탕을 옅게. 여러 날에 걸친 일정은 칸을 가로지르는 이어진 막대, 칸에 다 안 들어가면 "+n".
 * 막대는 누를 수 없고 칸을 누르면 그날을 고른다(아래 그날 목록). 좁은 화면은 막대 글자가 짧게 잘려도 막대 자체는 늘 보인다
 */
export function MonthGrid({
  month,
  selected,
  today,
  occurrences,
  holidays,
  deadlines,
  onMonth,
  onPick,
}: {
  /** 그 달 1일(yyyy-MM-01) */
  month: string;
  selected: string;
  today: string;
  occurrences: ScheduleOccurrence[];
  holidays: Holiday[];
  deadlines: MonthDeadline[];
  onMonth: (month: string) => void;
  onPick: (day: string) => void;
}) {
  const bars: Bar[] = [
    ...occurrences.map<Bar>((occurrence) => ({
      key: occurrence.key,
      from: occurrence.date,
      to: occurrence.to?.date ?? occurrence.date,
      title: occurrence.title,
      tone: occurrence.cancelled
        ? 'cancelled'
        : occurrence.changed || occurrence.makeup
          ? 'marked'
          : 'event',
    })),
    ...deadlines.map<Bar>((deadline) => ({
      key: `deadline:${deadline.key}`,
      from: deadline.date,
      to: deadline.date,
      title: deadline.title,
      tone: 'deadline',
    })),
  ];
  const holidayOn = (day: string) =>
    holidays.find((holiday) => day >= holiday.from && day <= holiday.to);
  const weeks = weeksOf(month);
  const [year, monthNumber] = month.split('-').map(Number);
  const shift = (n: number) =>
    onMonth(
      `${new Date(Date.UTC(year, monthNumber - 1 + n, 1)).toISOString().slice(0, 7)}-01`,
    );
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-1">
        <Text
          as="p"
          variant="subtitle"
          className="mr-auto tabular-nums"
          aria-live="polite"
        >
          {year}년 {monthNumber}월
        </Text>
        <Button
          variant="plain"
          size="icon-sm"
          icon="back"
          aria-label="지난달"
          onClick={() => shift(-1)}
        />
        <Button
          variant="plain"
          size="icon-sm"
          icon="chevronRight"
          aria-label="다음 달"
          onClick={() => shift(1)}
        />
      </div>
      <div role="group" aria-label={`${year}년 ${monthNumber}월 달력`}>
        <div aria-hidden className="grid grid-cols-7 pb-1">
          {[...WEEKDAYS].map((name) => (
            <Text
              key={name}
              as="span"
              variant="caption"
              weight="semibold"
              tone="muted"
              className="text-center"
            >
              {name}
            </Text>
          ))}
        </div>
        <div className="border-l border-t border-border/70">
          {weeks.map((week) => {
            const segments = lanesOf(week, bars);
            const hidden = week.map(
              (_, column) =>
                segments.filter(
                  (segment) =>
                    segment.lane >= LANES &&
                    segment.first <= column &&
                    column <= segment.last,
                ).length,
            );
            return (
              <div
                key={week[0]}
                className="relative"
                style={{ height: HEAD + LANES * LANE + MORE }}
              >
                <div className="absolute inset-0 grid grid-cols-7">
                  {week.map((day) => {
                    const inMonth = day.slice(0, 7) === month.slice(0, 7);
                    const isToday = day === today;
                    const isSelected = day === selected;
                    const holiday = holidayOn(day);
                    const count = bars.filter(
                      (bar) => bar.from <= day && day <= bar.to,
                    ).length;
                    return (
                      <button
                        key={day}
                        type="button"
                        aria-pressed={isSelected}
                        aria-label={[
                          `${Number(day.slice(5, 7))}월 ${Number(day.slice(8))}일 (${WEEKDAYS[weekdayOf(day)]})`,
                          isToday && '오늘',
                          holiday && (holiday.name ?? '쉬는 날'),
                          count > 0 ? `일정 ${count}개` : '일정 없음',
                        ]
                          .filter(Boolean)
                          .join(', ')}
                        onClick={() => onPick(day)}
                        className={cn(
                          'relative flex flex-col items-center justify-start border-b border-r border-border/70 outline-none pressable focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                          holiday && 'bg-foreground/5',
                        )}
                      >
                        <span
                          className={cn(
                            'mx-auto mt-0.5 grid size-6 place-items-center rounded-full text-caption font-semibold tabular-nums',
                            !inMonth && 'font-normal text-muted-foreground/60',
                            isSelected &&
                              !isToday &&
                              'bg-accent text-mint-foreground',
                            isToday && 'bg-primary text-primary-foreground',
                            isToday &&
                              isSelected &&
                              'ring-2 ring-primary ring-offset-1 ring-offset-background',
                          )}
                        >
                          {Number(day.slice(8))}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 grid grid-cols-7"
                  style={{
                    top: HEAD,
                    gridAutoRows: `${LANE}px`,
                  }}
                >
                  {segments
                    .filter((segment) => segment.lane < LANES)
                    .map((segment) => (
                      <span
                        key={segment.bar.key}
                        className={cn(
                          'mx-px mt-px flex min-w-0 items-center overflow-hidden px-1 text-micro font-semibold leading-none',
                          TONE[segment.bar.tone],
                          segment.clippedStart
                            ? 'rounded-l-none'
                            : 'rounded-l-[4px]',
                          segment.clippedEnd
                            ? 'rounded-r-none'
                            : 'rounded-r-[4px]',
                        )}
                        style={{
                          gridColumn: `${segment.first + 1} / ${segment.last + 2}`,
                          gridRow: segment.lane + 1,
                          height: BAR,
                        }}
                      >
                        <span className="min-w-0 truncate">
                          {segment.bar.title}
                        </span>
                      </span>
                    ))}
                  {hidden.map(
                    (count, column) =>
                      count > 0 && (
                        <Text
                          key={column}
                          as="span"
                          variant="micro"
                          weight="semibold"
                          tone="muted"
                          className="text-center"
                          style={{
                            gridColumn: column + 1,
                            gridRow: LANES + 1,
                            height: MORE,
                          }}
                        >
                          +{count}
                        </Text>
                      ),
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** 범례의 색 막대 견본(일정 · 바뀜 보강 · 취소 · 과제 마감 · 쉬는 날) */
export function MonthLegend() {
  const swatch = 'inline-block h-2.5 w-5 rounded-[3px]';
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1">
      {(
        [
          ['일정', 'bg-primary'],
          ['바뀜 · 보강', 'bg-amber'],
          ['취소', 'bg-destructive'],
          ['과제 마감', 'bg-foreground'],
          ['쉬는 날', 'bg-foreground/5 border border-border'],
        ] as const
      ).map(([name, color]) => (
        <span key={name} className="inline-flex items-center gap-1">
          <span aria-hidden className={cn(swatch, color)} />
          <Text as="span" variant="micro" tone="muted">
            {name}
          </Text>
        </span>
      ))}
    </div>
  );
}
