'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Badge,
  Button,
  Card,
  Skeleton,
  Text,
  ViewSwitch,
} from '@dearby/design-system';
import { ScheduleDetailSheet, type ScheduleDetail } from '@/entities/activity';
import {
  addDays,
  dateText,
  entryRange,
  minuteOfTime,
  mondayOf,
  placeText,
  seoulToday,
  spanText,
  useMyTimetable,
  type MineBlock,
} from '@/entities/timetable';
import { startNavigation } from '@/shared/lib';
import {
  LoadError,
  LoadingRegion,
  WeekGrid,
  type WeekGridItem,
} from '@/shared/ui';
import { useHolidaysIn } from '../model/schedule-marks';
import { CancelledCard, HolidayNotes, MarkBadges } from './ChangeNotes';
import { timetableHref } from './TimetableSummary';

/** 칸이 걸친 날들(yyyy-MM-dd). 날짜를 모르는 칸은 없다(서버가 날짜 있는 칸만 준다) */
function daysOf(block: MineBlock, from: string, to: string) {
  const start = block.from?.date ?? from;
  const end = block.to?.date ?? start;
  const days: string[] = [];
  for (let day = start; day <= end && days.length < 31; day = addDays(day, 1))
    if (day >= from && day <= to) days.push(day);
  return days;
}

/** 칸 하나의 일정 상세 시트 재료. 접속 링크는 이 화면이 보여 주지 않으므로 "온라인"만 적는다 */
function detailOf(block: MineBlock): ScheduleDetail {
  return {
    title: block.title
      ? `${block.activityName} · ${block.title}`
      : block.activityName,
    when: spanText(block.from, block.to),
    place: block.place,
    online: Boolean(block.onlineUrl),
    note: block.cancelled
      ? '취소'
      : block.makeup
        ? '보강'
        : block.changed
          ? '바뀐 일정'
          : undefined,
  };
}

/** 내 시간표 화면의 자리 */
export function WeekTimetableSkeleton() {
  return (
    <div className="flex flex-col gap-4 pt-2">
      <Skeleton className="h-9 w-1/2" />
      <Skeleton className="h-[120px] w-full rounded-xl" />
      <Skeleton className="h-[120px] w-full rounded-xl" />
    </div>
  );
}

const VIEW_ITEMS = [
  { value: 'list', icon: 'viewList', label: '목록으로 보기' },
  { value: 'grid', icon: 'viewGrid', label: '격자로 보기' },
] as const;

/**
 * 내 시간표(계약 02 "내 시간표", GET /v1/timetables/me?from=&to=): 확정된 모든 활동의 칸을 한 주(월~일)씩 날짜별 목록으로.
 * 칸은 활동 이름 · 일정 제목, 전체 시간과 장소, 겹치면 "겹쳐요", 안의 내 항목과 고를 것이 남은 시간대("고를 항목 n개 · 고르기").
 * 누르면 그 활동의 시간표. 주는 ‹ › 로 넘기고 "이번 주"로 돌아온다. 목록 · 격자는 오른쪽 아이콘 단추로 바꿔 본다
 */
export function WeekTimetable() {
  const today = seoulToday();
  const [monday, setMonday] = useState(() => mondayOf(today));
  const sunday = addDays(monday, 6);
  const { data, isPending, isError, refetch } = useMyTimetable(monday, sunday);
  const holidays = useHolidaysIn(monday, sunday);
  const days = Array.from({ length: 7 }, (_, index) => addDays(monday, index));
  const byDay = days.map((day) => ({
    day,
    blocks: (data?.blocks ?? []).filter(
      (block) =>
        !block.cancelled && daysOf(block, monday, sunday).includes(day),
    ),
    // 취소한 회차도 칸으로 온다(서버 #267): 그날 아래에 흐린 카드로 둔다
    cancelled: (data?.blocks ?? []).filter(
      (block) => block.cancelled && block.from?.date === day,
    ),
  }));
  const shown = byDay.filter(
    ({ blocks, cancelled }) => blocks.length > 0 || cancelled.length > 0,
  );
  const thisWeek = monday === mondayOf(today);
  // 계약 02 "내 시간표": 주간 격자와 목록 두 가지로 본다
  const [view, setView] = useState<'list' | 'grid'>('list');
  // 칸의 날짜 · 장소 줄을 누르면 여는 일정 상세 시트
  const [opened, setOpened] = useState<ScheduleDetail | null>(null);
  const notes: Record<string, string> = {};
  for (const { activityName, holiday } of holidays)
    for (const day of days)
      if (day >= holiday.from && day <= holiday.to)
        notes[day] = holiday.name ?? `${activityName} 쉬는 날`;
  const gridItems: WeekGridItem[] = (data?.blocks ?? []).map((block) => {
    const href = timetableHref(block.activityId);
    const title = block.title
      ? `${block.activityName} · ${block.title}`
      : block.activityName;
    return {
      key: `${block.activityId}:${block.scheduleId ?? ''}:${block.from?.date ?? ''}`,
      date: block.from?.date ?? monday,
      endDate: block.to?.date,
      start: block.from?.time ? minuteOfTime(block.from.time) : null,
      end: block.to?.time ? minuteOfTime(block.to.time) : null,
      title,
      detail: block.from?.time ?? undefined,
      label: [
        title,
        spanText(block.from, block.to),
        block.cancelled && '취소',
        block.changed && '바뀐 일정',
        block.makeup && '보강',
        block.overlapping && '겹쳐요',
      ]
        .filter(Boolean)
        .join(', '),
      tone: block.cancelled
        ? 'cancelled'
        : block.makeup
          ? 'special'
          : block.changed
            ? 'changed'
            : 'normal',
      href,
    };
  });
  return (
    <div className="flex flex-col gap-4 pt-2">
      <div className="flex flex-wrap items-center gap-1">
        <Button
          variant="plain"
          size="icon-sm"
          icon="back"
          aria-label="지난주"
          onClick={() => setMonday(addDays(monday, -7))}
        />
        <Text
          as="p"
          variant="innerTitle"
          className="whitespace-nowrap tabular-nums"
          aria-live="polite"
        >
          {dateText(monday)} ~ {dateText(sunday)}
        </Text>
        <Button
          variant="plain"
          size="icon-sm"
          icon="chevronRight"
          aria-label="다음 주"
          onClick={() => setMonday(addDays(monday, 7))}
        />
        <span className="flex-1" />
        {!thisWeek && (
          <Button
            variant="mint"
            size="sm"
            onClick={() => setMonday(mondayOf(today))}
          >
            이번 주
          </Button>
        )}
        {/* 같은 주를 목록 · 격자로 보는 전환은 아이콘 단추(2026-11-17 결정) */}
        <ViewSwitch
          label="보기"
          items={VIEW_ITEMS}
          value={view}
          onChange={setView}
          className="ml-auto"
        />
      </div>
      <LoadingRegion loading={isPending}>
        {isError && !data ? (
          <LoadError
            message="내 시간표를 불러오지 못했어요"
            onRetry={() => void refetch()}
          />
        ) : isPending ? (
          <WeekTimetableSkeleton />
        ) : (
          <div className="flex flex-col gap-5">
            {/* 이번 주에 걸친 쉬는 날(반복 일정의 회차가 빠진다) */}
            <HolidayNotes items={holidays} className="flex flex-col gap-2" />
            {view === 'grid' && (
              <WeekGrid
                days={days}
                today={today}
                items={gridItems}
                notes={notes}
              />
            )}
            {view === 'list' && shown.length === 0 && (
              <Text
                as="p"
                variant="body"
                tone="muted"
                className="py-10 text-center"
              >
                이번 주에는 일정이 없어요
              </Text>
            )}
            {view === 'list' &&
              shown.map(({ day, blocks, cancelled }) => (
                <section
                  key={day}
                  aria-label={dateText(day)}
                  className="flex flex-col gap-2.5"
                >
                  <Text as="h2" variant="rowTitle">
                    {dateText(day)}
                    {day === today && (
                      <Badge
                        variant="mint"
                        size="sm"
                        className="ml-1.5 align-[2px]"
                      >
                        오늘
                      </Badge>
                    )}
                  </Text>
                  {blocks.map((block) => (
                    <BlockCard
                      key={`${block.activityId}:${block.scheduleId ?? ''}:${block.from?.date ?? ''}`}
                      block={block}
                      day={day}
                      onOpen={() => setOpened(detailOf(block))}
                    />
                  ))}
                  {cancelled.map((block) => (
                    <CancelledCard
                      key={`${block.activityId}:${block.scheduleId ?? ''}:${block.from?.date ?? ''}`}
                      block={block}
                    />
                  ))}
                </section>
              ))}
          </div>
        )}
      </LoadingRegion>
      <ScheduleDetailSheet detail={opened} onClose={() => setOpened(null)} />
    </div>
  );
}

function BlockCard({
  block,
  day,
  onOpen,
}: {
  block: MineBlock;
  day: string;
  onOpen: () => void;
}) {
  const href = timetableHref(block.activityId);
  const entries = block.entries.filter(
    (entry) =>
      (entry.startAt?.date ?? day) === day && entry.item?.kind !== 'BREAK',
  );
  const place = placeText(block.place);
  return (
    <Card className="relative">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <Text as="p" variant="innerTitle">
            <Link
              href={href}
              onNavigate={() => startNavigation(href)}
              className="outline-none after:absolute after:inset-0 after:rounded-[inherit] focus-visible:after:ring-2 focus-visible:after:ring-ring"
            >
              {block.activityName}
              {block.title ? ` · ${block.title}` : ''}
            </Link>
          </Text>
          {/* 카드 전체는 그 활동의 시간표로 가는 링크라, 날짜 · 장소 줄을 그 위에 얹은 단추로 일정 상세를 연다 */}
          <button
            type="button"
            aria-label={`${[
              spanText(block.from, block.to),
              place,
              block.onlineUrl && '온라인',
            ]
              .filter(Boolean)
              .join(', ')}, 일정 상세`}
            onClick={onOpen}
            className="relative -my-0.5 block max-w-full rounded-md py-0.5 text-left outline-none pressable focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Text as="span" variant="caption" tone="muted">
              {[spanText(block.from, block.to), place]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </button>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <MarkBadges block={block} />
          {block.overlapping && (
            <Badge variant="destructive" size="sm">
              겹쳐요
            </Badge>
          )}
        </div>
      </div>
      {entries.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1.5">
          {entries.map((entry, index) => (
            <li
              // 같은 시간대의 고르기와 항목이 섞여 시각과 자리로 둔다
              key={`${entry.item?.id ?? 'choice'}-${entry.start.time}-${index}`}
              className="flex gap-3"
            >
              <Text
                as="span"
                variant="caption"
                tone="muted"
                className="w-11 shrink-0 tabular-nums"
              >
                {entry.start.time}
              </Text>
              <Text as="span" variant="caption" className="min-w-0 flex-1">
                {entry.type === 'CHOICE' ? (
                  <>
                    고를 항목 {entry.count}개 ·{' '}
                    <span className="font-semibold text-accent-foreground">
                      고르기
                    </span>
                  </>
                ) : (
                  <>
                    {entry.item?.title}
                    <span className="text-muted-foreground">
                      {' '}
                      · {entryRange(entry)}
                    </span>
                  </>
                )}
              </Text>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
