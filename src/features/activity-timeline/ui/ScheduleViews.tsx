'use client';

import { useState } from 'react';
import { Badge, Button, cn, Text, ViewSwitch } from '@dearby/design-system';
import {
  effectivePlace,
  firstMonth,
  occurrencesIn,
  placeName,
  plusDays,
  type Holiday,
  type Place,
  type Schedule,
  type ScheduleDetail,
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
import { MonthGrid, MonthLegend } from './MonthGrid';

// 프로그램의 일정 보기(계약 02 "활동의 시간표"의 프로그램: 달력 · 주간 격자 · 일정 목록, 달력이 기본).
// 재료는 활동 상세의 타임라인 일정(내 구분으로 해석한 활동 일정)과 쉬는 날, 볼 수 있으면 과제 마감이다.
// 반복은 화면이 펼친다(entities/activity lib/occurrences): 서버의 펼친 회차는 오늘부터 92일뿐이다

export type ScheduleView = 'calendar' | 'week' | 'list';

const VIEW_ITEMS = [
  { value: 'calendar', icon: 'calendar', label: '달력으로 보기' },
  { value: 'week', icon: 'viewWeek', label: '주간으로 보기' },
  { value: 'list', icon: 'viewList', label: '목록으로 보기' },
] as const;

/**
 * 달력 · 주간 · 목록 보기 전환(같은 일정을 다른 모양으로 보는 전환이라 분할 전환 대신 아이콘 단추, 2026-11-17 결정).
 * 일정 카드 제목 줄 오른쪽에 놓는다(디자인 시스템 ViewSwitch)
 */
export function ScheduleViewSwitch({
  value,
  onChange,
}: {
  value: ScheduleView;
  onChange: (view: ScheduleView) => void;
}) {
  return (
    <ViewSwitch
      label="일정 보기"
      items={VIEW_ITEMS}
      value={value}
      onChange={onChange}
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

/**
 * 일정 줄에 보이는 장소 글. 일정마다 장소가 다른 활동(perPlace)이면 그 회차의 실제 장소(회차 장소, 없으면 활동 장소)의 이름이고,
 * 그 밖에는 지금처럼 회차에 적은 장소만
 */
function placeOf(
  occurrence: ScheduleOccurrence,
  activityPlace: Place | null,
  perPlace: boolean,
) {
  return perPlace
    ? placeName(
        effectivePlace(occurrence.place, occurrence.onlineUrl, activityPlace),
      )
    : placeText(occurrence.place);
}

/** 회차 상세 시트의 재료(회차 장소를 활동 장소까지 물려받아) */
function detailOf(
  occurrence: ScheduleOccurrence,
  activityPlace: Place | null,
): ScheduleDetail {
  return {
    title: occurrence.title,
    when: `${dateText(occurrence.date)} ${timeText(occurrence)}`,
    place: effectivePlace(
      occurrence.place,
      occurrence.onlineUrl,
      activityPlace,
    ),
    online: Boolean(occurrence.onlineUrl),
    onlineUrl: occurrence.onlineUrl,
    note: occurrence.cancelled
      ? '취소'
      : occurrence.makeup
        ? '보강'
        : occurrence.changed
          ? '바뀐 일정'
          : undefined,
  };
}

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
  activityPlace,
  perPlace,
  onOpen,
}: {
  activityId: string;
  view: Exclude<ScheduleView, 'list'>;
  schedules: Schedule[];
  holidays: Holiday[];
  today: string;
  /** 활동 장소(회차에 장소가 없으면 물려받는다) */
  activityPlace: Place | null;
  /** 일정마다 장소가 다른 활동인지: 그때만 줄과 칸에 장소를 보인다 */
  perPlace: boolean;
  /** 회차 줄을 누르면 일정 상세 시트를 연다 */
  onOpen: (detail: ScheduleDetail) => void;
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
          activityPlace={activityPlace}
          perPlace={perPlace}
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
        activityPlace={activityPlace}
        perPlace={perPlace}
        onOpen={onOpen}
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
  return (
    <div className="flex flex-col gap-2">
      <MonthGrid
        month={month}
        selected={selected}
        today={today}
        occurrences={occurrences}
        holidays={holidays}
        deadlines={deadlines}
        onMonth={onMonth}
        onPick={onPick}
      />
      <MonthLegend />
    </div>
  );
}

function WeekView({
  monday,
  today,
  selected,
  occurrences,
  holidays,
  activityPlace,
  perPlace,
  onWeek,
  onPick,
}: {
  monday: string;
  today: string;
  selected: string;
  occurrences: ScheduleOccurrence[];
  holidays: Holiday[];
  activityPlace: Place | null;
  perPlace: boolean;
  onWeek: (monday: string) => void;
  onPick: (day: string) => void;
}) {
  const days = Array.from({ length: 7 }, (_, index) => plusDays(monday, index));
  const notes: Record<string, string> = {};
  for (const day of days) {
    const holiday = holidayOn(day, holidays);
    if (holiday) notes[day] = holiday.name ?? '쉬는 날';
  }
  const items: WeekGridItem[] = occurrences.map((occurrence) => {
    const place = perPlace ? placeOf(occurrence, activityPlace, true) : '';
    return {
      key: occurrence.key,
      date: occurrence.date,
      endDate: occurrence.to?.date,
      start: occurrence.from.time ? minuteOfTime(occurrence.from.time) : null,
      end: occurrence.to?.time ? minuteOfTime(occurrence.to.time) : null,
      title: occurrence.title,
      detail:
        [occurrence.from.time, place].filter(Boolean).join(' ') || undefined,
      label: [
        dateText(occurrence.date),
        occurrence.title,
        timeText(occurrence),
        place,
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
    };
  });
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
  activityPlace,
  perPlace,
  onOpen,
}: {
  day: string;
  occurrences: ScheduleOccurrence[];
  holiday: Holiday | undefined;
  deadlines: Deadline[];
  activityPlace: Place | null;
  perPlace: boolean;
  onOpen: (detail: ScheduleDetail) => void;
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
        {occurrences.map((occurrence) => {
          const place = placeOf(occurrence, activityPlace, perPlace);
          return (
            <li key={occurrence.key}>
              <button
                type="button"
                aria-label={[
                  occurrence.title,
                  timeText(occurrence),
                  place,
                  occurrence.onlineUrl && '온라인',
                  occurrence.cancelled && '취소',
                  occurrence.makeup && '보강',
                  !occurrence.cancelled && occurrence.changed && '바뀜',
                ]
                  .filter(Boolean)
                  .join(', ')}
                onClick={() => onOpen(detailOf(occurrence, activityPlace))}
                className="flex w-full items-start gap-3 rounded-lg text-left outline-none pressable focus-visible:ring-2 focus-visible:ring-ring"
              >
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
                  {(place || occurrence.onlineUrl) && (
                    <Text as="p" variant="micro" tone="muted" truncate>
                      {[place, occurrence.onlineUrl && '온라인']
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
              </button>
            </li>
          );
        })}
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
