'use client';

import { useState, type ComponentProps } from 'react';
import {
  Badge,
  Button,
  Calendar,
  CalendarDayButton,
  cn,
  Segmented,
  Text,
} from '@dearby/design-system';
import {
  calendarDateOf,
  firstMonth,
  occurrencesIn,
  plusDays,
  textOf,
  type Holiday,
  type Schedule,
  type ScheduleOccurrence,
} from '@/entities/activity';
import { useAssignments } from '@/entities/assignment';
import {
  dateText,
  minuteOfTime,
  mondayOf,
  placeText,
} from '@/entities/timetable';
import { WeekGrid, type WeekGridItem } from '@/shared/ui';

// 프로그램의 일정 보기(계약 02 "활동의 시간표"의 프로그램: 달력 · 주간 격자 · 일정 목록, 달력이 기본).
// 재료는 활동 상세의 타임라인 일정(내 구분으로 해석한 활동 일정)과 쉬는 날, 볼 수 있으면 과제 마감이다.
// 반복은 화면이 펼친다(entities/activity lib/occurrences): 서버의 펼친 회차는 오늘부터 92일뿐이다

export type ScheduleView = 'calendar' | 'week' | 'list';

const VIEWS = ['calendar', 'week', 'list'] as const;
const VIEW_LABELS: Record<ScheduleView, string> = {
  calendar: '달력',
  week: '주간',
  list: '목록',
};

/** 달력 · 주간 · 목록 분할 전환 */
export function ScheduleViewSwitch({
  value,
  onChange,
}: {
  value: ScheduleView;
  onChange: (view: ScheduleView) => void;
}) {
  return (
    <Segmented
      label="일정 보기"
      items={VIEWS}
      value={value}
      onChange={onChange}
      labels={VIEW_LABELS}
      className="mb-3"
    />
  );
}

/** 과제 마감 하나(달력에 일정과 다른 모양으로) */
type Deadline = {
  key: string;
  date: string;
  title: string;
  time: string | null;
};

const monthEnd = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
};

/** 회차의 시각 글: "19:00 ~ 21:00", 여러 날이면 끝 날짜도, 하루 종일이면 "하루 종일" */
function timeText(occurrence: ScheduleOccurrence) {
  const { from, to } = occurrence;
  if (!from.time)
    return to && to.date !== from.date ? `~ ${dateText(to.date)}` : '하루 종일';
  if (!to) return from.time;
  if (to.date !== from.date)
    return `${from.time} ~ ${dateText(to.date)} ${to.time ?? ''}`.trim();
  return to.time ? `${from.time} ~ ${to.time}` : from.time;
}

/** 주 머리: "11월 9일 ~ 15일", 달이 바뀌면 "11월 30일 ~ 12월 6일" */
const weekText = (monday: string) => {
  const sunday = plusDays(monday, 6);
  const [, m1, d1] = monday.split('-').map(Number);
  const [, m2, d2] = sunday.split('-').map(Number);
  return `${m1}월 ${d1}일 ~ ${m1 === m2 ? '' : `${m2}월 `}${d2}일`;
};

const holidayOn = (day: string, holidays: Holiday[]) =>
  holidays.find((holiday) => day >= holiday.from && day <= holiday.to);

/**
 * 달력 · 주간 격자 본문. view가 list면 그리지 않는다(목록은 부르는 쪽의 타임라인 줄).
 * 날짜를 누르면 아래에 그날의 일정 · 쉬는 날 · 과제 마감이 나온다
 */
export function ScheduleCalendar({
  activityId,
  view,
  schedules,
  holidays,
  today,
}: {
  activityId: string;
  view: Exclude<ScheduleView, 'list'>;
  schedules: Schedule[];
  holidays: Holiday[];
  today: string;
}) {
  const [month, setMonth] = useState(() => firstMonth(schedules, today));
  const [selected, setSelected] = useState(() =>
    month === `${today.slice(0, 7)}-01` ? today : month,
  );
  const [monday, setMonday] = useState(() => mondayOf(selected));
  const assignments = useAssignments(activityId);
  const deadlines: Deadline[] = (assignments.data?.items ?? []).map(
    (assignment) => ({
      key: assignment.id,
      date: assignment.dueAt.date,
      title: assignment.title,
      time: assignment.dueAt.time,
    }),
  );
  // 달력은 앞뒤 달의 날도 보이므로 한 주씩 넓혀 펼친다
  const from = view === 'calendar' ? plusDays(month, -7) : monday;
  const to =
    view === 'calendar' ? plusDays(monthEnd(month), 7) : plusDays(monday, 6);
  const occurrences = occurrencesIn(schedules, holidays, from, to);
  const onDay = (day: string) =>
    occurrences.filter(
      (occurrence) =>
        day >= occurrence.date &&
        day <= (occurrence.to?.date ?? occurrence.date),
    );
  const pick = (day: string) => {
    setSelected(day);
    setMonday(mondayOf(day));
    setMonth(`${day.slice(0, 7)}-01`);
  };

  return (
    <div className="flex flex-col gap-3">
      {view === 'calendar' ? (
        <MonthCalendar
          month={month}
          selected={selected}
          today={today}
          occurrences={occurrences}
          holidays={holidays}
          deadlines={deadlines}
          onMonth={setMonth}
          onPick={pick}
        />
      ) : (
        <WeekView
          monday={monday}
          today={today}
          selected={selected}
          occurrences={occurrences}
          holidays={holidays}
          onWeek={(next) => {
            setMonday(next);
            pick(next <= today && today <= plusDays(next, 6) ? today : next);
          }}
          onPick={pick}
        />
      )}
      <DayList
        day={selected}
        occurrences={onDay(selected)}
        holiday={holidayOn(selected, holidays)}
        deadlines={deadlines.filter((deadline) => deadline.date === selected)}
      />
    </div>
  );
}

function MonthCalendar({
  month,
  selected,
  today,
  occurrences,
  holidays,
  deadlines,
  onMonth,
  onPick,
}: {
  month: string;
  selected: string;
  today: string;
  occurrences: ScheduleOccurrence[];
  holidays: Holiday[];
  deadlines: Deadline[];
  onMonth: (month: string) => void;
  onPick: (day: string) => void;
}) {
  const dates = (list: string[]) =>
    [...new Set(list)].map((day) => calendarDateOf(day) as Date);
  const live = occurrences.filter((occurrence) => !occurrence.cancelled);
  const holidayDays: string[] = [];
  for (const holiday of holidays)
    for (
      let day = holiday.from;
      day <= holiday.to && holidayDays.length < 400;
      day = plusDays(day, 1)
    )
      holidayDays.push(day);
  return (
    <div>
      <Calendar
        mode="single"
        month={calendarDateOf(month)}
        onMonthChange={(date) => onMonth(textOf(date))}
        selected={calendarDateOf(selected)}
        onSelect={(date) => date && onPick(textOf(date))}
        today={calendarDateOf(today)}
        modifiers={{
          event: dates(live.map((occurrence) => occurrence.date)),
          marked: dates(
            live
              .filter((occurrence) => occurrence.changed || occurrence.makeup)
              .map((occurrence) => occurrence.date),
          ),
          cancelled: dates(
            occurrences
              .filter((occurrence) => occurrence.cancelled)
              .map((occurrence) => occurrence.date),
          ),
          deadline: dates(deadlines.map((deadline) => deadline.date)),
          holiday: dates(holidayDays),
        }}
        components={{ DayButton: MarkedDay }}
        className="p-0"
        classNames={{
          root: 'w-full',
          months: 'relative flex flex-col',
          month: 'grid w-full grid-cols-[1fr_auto] items-center gap-y-1',
          month_grid: 'col-span-2 w-full',
          weekdays: 'flex',
          weekday:
            'flex-1 select-none pb-1 text-caption font-semibold text-muted-foreground',
          week: 'mt-0.5 flex',
          day: 'relative flex-1 select-none p-0 text-center',
        }}
      />
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 px-1">
        <Legend dot="size-1.5 rounded-full bg-primary">일정</Legend>
        <Legend dot="size-1.5 rounded-full bg-amber">바뀜 · 보강</Legend>
        <Legend dot="size-1.5 rounded-full bg-destructive">취소</Legend>
        <Legend dot="size-1.5 rounded-[1px] bg-foreground">과제 마감</Legend>
        <Legend dot="size-3 rounded-full border border-dashed border-muted-foreground">
          쉬는 날
        </Legend>
      </div>
    </div>
  );
}

function Legend({ dot, children }: { dot: string; children: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span aria-hidden className={dot} />
      <Text as="span" variant="micro" tone="muted">
        {children}
      </Text>
    </span>
  );
}

/** 달력의 날짜 원: 아래에 표시 점(일정 · 바뀜 · 취소 · 과제 마감), 쉬는 날은 회색 면 */
function MarkedDay({
  modifiers,
  className,
  children,
  ...props
}: ComponentProps<typeof CalendarDayButton>) {
  const marks = [
    modifiers.event && 'size-1 rounded-full bg-primary',
    modifiers.marked && 'size-1 rounded-full bg-amber',
    modifiers.cancelled && 'size-1 rounded-full bg-destructive',
    modifiers.deadline && 'size-1 rounded-[1px] bg-foreground',
  ].filter((mark): mark is string => Boolean(mark));
  const filled = modifiers.selected || modifiers.today;
  return (
    <CalendarDayButton
      modifiers={modifiers}
      className={cn(
        'relative',
        modifiers.holiday &&
          !filled &&
          'border border-dashed border-muted-foreground/60 text-muted-foreground',
        className,
      )}
      {...props}
    >
      {children}
      {marks.length > 0 && (
        <span
          aria-hidden
          className="absolute bottom-1 left-1/2 flex -translate-x-1/2 gap-0.5"
        >
          {marks.map((mark) => (
            <span key={mark} className={cn(mark, filled && 'bg-current')} />
          ))}
        </span>
      )}
    </CalendarDayButton>
  );
}

function WeekView({
  monday,
  today,
  selected,
  occurrences,
  holidays,
  onWeek,
  onPick,
}: {
  monday: string;
  today: string;
  selected: string;
  occurrences: ScheduleOccurrence[];
  holidays: Holiday[];
  onWeek: (monday: string) => void;
  onPick: (day: string) => void;
}) {
  const days = Array.from({ length: 7 }, (_, index) => plusDays(monday, index));
  const notes: Record<string, string> = {};
  for (const day of days) {
    const holiday = holidayOn(day, holidays);
    if (holiday) notes[day] = holiday.name ?? '쉬는 날';
  }
  const items: WeekGridItem[] = occurrences.map((occurrence) => ({
    key: occurrence.key,
    date: occurrence.date,
    endDate: occurrence.to?.date,
    start: occurrence.from.time ? minuteOfTime(occurrence.from.time) : null,
    end: occurrence.to?.time ? minuteOfTime(occurrence.to.time) : null,
    title: occurrence.title,
    detail: occurrence.from.time ?? undefined,
    label: [
      dateText(occurrence.date),
      occurrence.title,
      timeText(occurrence),
      occurrence.cancelled && '취소',
      occurrence.changed && '바뀐 일정',
      occurrence.makeup && '보강',
    ]
      .filter(Boolean)
      .join(', '),
    tone: occurrence.cancelled
      ? 'cancelled'
      : occurrence.makeup
        ? 'special'
        : occurrence.changed
          ? 'changed'
          : 'normal',
    onSelect: () => onPick(occurrence.date),
  }));
  const thisWeek = mondayOf(today) === monday;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-1">
        <Button
          variant="plain"
          size="icon-sm"
          icon="back"
          aria-label="지난주"
          onClick={() => onWeek(plusDays(monday, -7))}
        />
        <Text
          as="p"
          variant="innerTitle"
          className="tabular-nums"
          aria-live="polite"
        >
          {weekText(monday)}
        </Text>
        <Button
          variant="plain"
          size="icon-sm"
          icon="chevronRight"
          aria-label="다음 주"
          onClick={() => onWeek(plusDays(monday, 7))}
        />
        <span className="flex-1" />
        {!thisWeek && (
          <Button
            variant="mint"
            size="sm"
            onClick={() => onWeek(mondayOf(today))}
          >
            이번 주
          </Button>
        )}
      </div>
      <WeekGrid
        days={days}
        today={today}
        items={items}
        notes={notes}
        selected={selected}
        onSelectDay={onPick}
      />
    </div>
  );
}

/** 고른 날의 일정 · 쉬는 날 · 과제 마감 */
function DayList({
  day,
  occurrences,
  holiday,
  deadlines,
}: {
  day: string;
  occurrences: ScheduleOccurrence[];
  holiday: Holiday | undefined;
  deadlines: Deadline[];
}) {
  const empty = occurrences.length === 0 && !holiday && deadlines.length === 0;
  return (
    <section
      aria-label={`${dateText(day)} 일정`}
      aria-live="polite"
      className="flex flex-col gap-2 border-t-[.5px] border-border pt-3"
    >
      <Text as="h3" variant="innerTitle">
        {dateText(day)}
      </Text>
      {empty && (
        <Text as="p" variant="caption" tone="muted">
          이 날에는 일정이 없어요
        </Text>
      )}
      <ul className="flex flex-col gap-2">
        {holiday && (
          <li className="flex items-start gap-2">
            <Badge
              variant="muted"
              size="sm"
              className="mt-px min-w-[52px] shrink-0 justify-center"
            >
              쉬는 날
            </Badge>
            <Text as="p" variant="caption" tone="muted">
              {holiday.name ?? '반복 일정이 열리지 않아요'}
            </Text>
          </li>
        )}
        {occurrences.map((occurrence) => (
          <li key={occurrence.key} className="flex items-start gap-3">
            <Text
              as="span"
              variant="caption"
              tone="muted"
              className="w-[92px] shrink-0 tabular-nums"
            >
              {timeText(occurrence)}
            </Text>
            <div className="min-w-0 flex-1">
              <Text
                as="p"
                variant="caption"
                weight="semibold"
                className={cn(
                  occurrence.cancelled &&
                    'text-muted-foreground line-through decoration-1',
                )}
              >
                {occurrence.title}
              </Text>
              {(placeText(occurrence.place) || occurrence.onlineUrl) && (
                <Text as="p" variant="micro" tone="muted">
                  {[
                    placeText(occurrence.place),
                    occurrence.onlineUrl && '온라인',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              )}
            </div>
            {occurrence.cancelled ? (
              <Badge variant="destructive" size="sm">
                취소
              </Badge>
            ) : occurrence.makeup ? (
              <Badge size="sm">보강</Badge>
            ) : (
              occurrence.changed && (
                <Badge variant="mint" size="sm">
                  바뀜
                </Badge>
              )
            )}
          </li>
        ))}
        {deadlines.map((deadline) => (
          <li key={deadline.key} className="flex items-start gap-3">
            <Text
              as="span"
              variant="caption"
              tone="muted"
              className="w-[92px] shrink-0 tabular-nums"
            >
              {deadline.time ?? '23:59'} 마감
            </Text>
            <Text
              as="p"
              variant="caption"
              weight="semibold"
              className="min-w-0 flex-1"
            >
              과제 · {deadline.title}
            </Text>
          </li>
        ))}
      </ul>
    </section>
  );
}
