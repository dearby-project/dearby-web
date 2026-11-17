'use client';

import Link from 'next/link';
import { cn, Text } from '@dearby/design-system';

/** 칸의 모양: 보통(민트 면) · 보강(청록 채움) · 바뀐 회차(민트 면에 호박색 테두리) · 취소(점선, 가운데 줄) */
export type WeekGridTone = 'normal' | 'special' | 'changed' | 'cancelled';

/** 격자의 칸 하나. 시각을 모르면(하루 종일) 위의 종일 줄에 놓는다 */
export type WeekGridItem = {
  key: string;
  /** 시작 날짜(yyyy-MM-dd) */
  date: string;
  /** 시작 · 끝(그날 0시부터 분). start가 null이면 하루 종일 */
  start: number | null;
  end: number | null;
  /** 끝나는 날(여러 날에 걸치면). 없으면 date와 같다 */
  endDate?: string;
  title: string;
  /** 칸 아래 작은 글(시각 · 장소) */
  detail?: string;
  /** 화면 읽기 프로그램에 읽힐 이름(없으면 title · detail) */
  label?: string;
  tone: WeekGridTone;
  href?: string;
  onSelect?: () => void;
};

const TONE: Record<WeekGridTone, string> = {
  normal: 'bg-accent text-mint-foreground',
  special: 'bg-primary text-primary-foreground',
  changed: 'bg-accent text-mint-foreground ring-2 ring-inset ring-amber',
  cancelled:
    'border border-dashed border-border bg-transparent text-muted-foreground line-through decoration-1',
};

const WEEKDAY = '일월화수목금토';
const utc = (date: string) => Date.parse(`${date}T00:00:00Z`);
const weekdayOf = (date: string) => WEEKDAY[new Date(utc(date)).getUTCDay()];

/** 칸 하나를 그날 몫으로(시간 열에 놓는 칸은 하루 안의 것이다) */
function pieces(items: WeekGridItem[], day: string) {
  return items.flatMap((item) => {
    const last = item.endDate ?? item.date;
    if (item.start === null || day < item.date || day > last) return [];
    const start = day === item.date ? item.start : 0;
    const end =
      day === last ? (item.end ?? Math.min(item.start + 60, 24 * 60)) : 24 * 60;
    return [{ item, start, end: Math.max(end, start + 30) }];
  });
}

/** 겹치는 조각은 나란히(그날 안에서 앞에서부터 빈 줄을 채운다) */
function lanes(list: { start: number; end: number }[]) {
  const ends: number[] = [];
  const lane = list.map((piece) => {
    const free = ends.findIndex((end) => end <= piece.start);
    const at = free === -1 ? ends.length : free;
    ends[at] = piece.end;
    return at;
  });
  return { lane, count: Math.max(1, ends.length) };
}

/**
 * 주간 격자(계약 02 "주간 격자: 가로는 요일, 세로는 시간"): 머리에 요일 · 날짜(오늘은 청록 원)와 그날의 한 줄 표시(쉬는 날 이름 등),
 * 종일 칸 줄, 시각 열과 칸. 칸 높이는 길이에 비례하고 겹치면 나란히 놓는다. 화면이 좁아도 그대로 쓴다(계약).
 * 칸은 href가 있으면 링크, onSelect가 있으면 단추다
 */
export function WeekGrid({
  days,
  today,
  items,
  notes = {},
  hourHeight = 44,
  minHour = 9,
  maxHour = 21,
  span = 6,
  selected,
  onSelectDay,
  className,
}: {
  /** 그 주의 날들(yyyy-MM-dd, 7개) */
  days: string[];
  today: string;
  items: WeekGridItem[];
  /** 날짜마다 머리 아래에 둘 짧은 표시("쉬는 날") */
  notes?: Record<string, string>;
  hourHeight?: number;
  /** 칸이 없어도 보일 시간대(칸이 밖에 있으면 넓힌다) */
  minHour?: number;
  maxHour?: number;
  /** 칸이 있을 때 적어도 보일 시간 수 */
  span?: number;
  /** 고른 날(머리를 눌러 고른다) */
  selected?: string;
  onSelectDay?: (day: string) => void;
  className?: string;
}) {
  // 여러 날에 걸친 칸은 캘린더 앱처럼 위의 종일 줄에 날마다 놓는다(시간 열을 하루 넘게 늘이지 않는다)
  const multiDay = (item: WeekGridItem) =>
    (item.endDate ?? item.date) > item.date;
  const timed = items.filter((item) => item.start !== null && !multiDay(item));
  const allDay = items.filter((item) => item.start === null || multiDay(item));
  // 칸이 있으면 칸이 든 시간대만(앞뒤 한 시간, 적어도 span시간), 없으면 minHour ~ maxHour
  const all = days.flatMap((day) => pieces(timed, day));
  const starts = all.map((piece) => Math.floor(piece.start / 60));
  const ends = all.map((piece) => Math.ceil(piece.end / 60));
  let from = all.length ? Math.max(0, Math.min(...starts) - 1) : minHour;
  let to = all.length ? Math.min(24, Math.max(...ends) + 1) : maxHour;
  while (to - from < span) {
    if (from > 0) from -= 1;
    if (to - from < span && to < 24) to += 1;
  }
  const hours = Array.from({ length: to - from }, (_, index) => from + index);
  const columns = 'grid grid-cols-[32px_repeat(7,minmax(0,1fr))]';
  return (
    <div className={cn('flex flex-col', className)}>
      <div className={cn(columns, 'items-end pb-1.5')}>
        <span />
        {days.map((day) => {
          const isToday = day === today;
          const head = (
            <>
              <Text as="span" variant="micro" tone="muted">
                {weekdayOf(day)}
              </Text>
              <span
                className={cn(
                  'flex size-7 items-center justify-center rounded-full text-caption font-semibold tabular-nums',
                  isToday && 'bg-primary text-primary-foreground',
                  !isToday &&
                    selected === day &&
                    'bg-accent text-mint-foreground',
                )}
              >
                {Number(day.slice(8))}
              </span>
            </>
          );
          return onSelectDay ? (
            <button
              key={day}
              type="button"
              aria-pressed={selected === day}
              aria-label={`${Number(day.slice(5, 7))}월 ${Number(day.slice(8))}일 (${weekdayOf(day)})${isToday ? ', 오늘' : ''}`}
              onClick={() => onSelectDay(day)}
              className="flex flex-col items-center gap-0.5 rounded-lg outline-none pressable focus-visible:ring-2 focus-visible:ring-ring"
            >
              {head}
            </button>
          ) : (
            <div key={day} className="flex flex-col items-center gap-0.5">
              {head}
            </div>
          );
        })}
      </div>
      {(Object.keys(notes).some((day) => days.includes(day)) ||
        allDay.length > 0) && (
        <div
          className={cn(columns, 'gap-y-1 border-t-[.5px] border-border py-1')}
        >
          <Text
            as="span"
            variant="micro"
            tone="muted"
            className="self-center text-center"
          >
            종일
          </Text>
          {days.map((day) => (
            <div key={day} className="flex min-w-0 flex-col gap-0.5 px-px">
              {notes[day] && (
                <Text
                  as="span"
                  variant="micro"
                  tone="muted"
                  truncate
                  className="rounded-[6px] bg-muted px-1 text-center"
                >
                  {notes[day]}
                </Text>
              )}
              {allDay
                .filter(
                  (item) =>
                    day >= item.date && day <= (item.endDate ?? item.date),
                )
                .map((item) => (
                  <Cell
                    key={item.key}
                    item={item}
                    className="px-1 py-0.5"
                    compact
                  />
                ))}
            </div>
          ))}
        </div>
      )}
      <div className={cn(columns, 'relative border-t-[.5px] border-border')}>
        <div>
          {hours.map((hour) => (
            <Text
              key={hour}
              as="span"
              variant="micro"
              tone="muted"
              className="block -translate-y-1.5 pr-1 text-right tabular-nums"
              style={{ height: hourHeight }}
            >
              {hour === from ? '' : hour}
            </Text>
          ))}
        </div>
        {days.map((day) => {
          const list = pieces(timed, day).sort((a, b) => a.start - b.start);
          const { lane, count } = lanes(list);
          return (
            <div
              key={day}
              className={cn(
                'relative border-l-[.5px] border-border',
                notes[day] && 'bg-muted/50',
              )}
              style={{
                height: hours.length * hourHeight,
                backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent ${hourHeight - 0.5}px, var(--border) ${hourHeight - 0.5}px, var(--border) ${hourHeight}px)`,
              }}
            >
              {list.map((piece, index) => (
                <Cell
                  key={`${piece.item.key}:${day}`}
                  item={piece.item}
                  className="absolute px-1 py-0.5"
                  style={{
                    top: ((piece.start - from * 60) / 60) * hourHeight + 1,
                    height: ((piece.end - piece.start) / 60) * hourHeight - 2,
                    left: `calc(${(lane[index] / count) * 100}% + 1px)`,
                    width: `calc(${100 / count}% - 2px)`,
                  }}
                />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Cell({
  item,
  className,
  style,
  compact,
}: {
  item: WeekGridItem;
  className?: string;
  style?: React.CSSProperties;
  compact?: boolean;
}) {
  const body = (
    <>
      <Text
        as="span"
        variant="micro"
        weight="semibold"
        className="line-clamp-2 break-all leading-tight"
      >
        {item.title}
      </Text>
      {item.detail && !compact && (
        <Text
          as="span"
          variant="micro"
          className="line-clamp-2 break-all leading-tight opacity-80"
        >
          {item.detail}
        </Text>
      )}
    </>
  );
  const base = cn(
    'flex min-w-0 flex-col overflow-hidden rounded-[6px] text-left',
    TONE[item.tone],
    className,
  );
  const label =
    item.label ?? [item.title, item.detail].filter(Boolean).join(', ');
  if (item.href)
    return (
      <Link
        href={item.href}
        aria-label={label}
        className={cn(
          base,
          'outline-none pressable focus-visible:ring-2 focus-visible:ring-ring',
        )}
        style={style}
      >
        {body}
      </Link>
    );
  if (item.onSelect)
    return (
      <button
        type="button"
        aria-label={label}
        onClick={item.onSelect}
        className={cn(
          base,
          'outline-none pressable focus-visible:ring-2 focus-visible:ring-ring',
        )}
        style={style}
      >
        {body}
      </button>
    );
  return (
    <div className={base} style={style} aria-label={label} role="note">
      {body}
    </div>
  );
}
