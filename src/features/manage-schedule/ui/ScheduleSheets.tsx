'use client';

import { useState } from 'react';
import {
  Button,
  Checkbox,
  DatePicker,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  Sheet,
  Skeleton,
  Text,
  TimePicker,
} from '@dearby/design-system';
import {
  calendarDateOf as dateOf,
  textOf,
  type OccurrenceChangeInput,
} from '@/entities/activity';
import { dateText } from '@/entities/timetable';
import { withScheme } from '@/shared/lib';
import { AdaptiveSheetContent } from '@/shared/ui';
import { canSplitAt } from '../lib/schedule-host';
import type { ScheduleHost } from '../model/schedule-host';

/** 시각 칸의 Enter가 시트의 폼을 제출하지 않게 막는다(DateRow와 같다) */
const keepEnter = (event: React.KeyboardEvent) => {
  if (event.key === 'Enter' && event.target instanceof HTMLInputElement)
    event.preventDefault();
};

/** 쉬는 날 추가 시트: 시작 · 끝(선택, 하루면 비운다) · 이름(선택, 30자) */
export function HolidaySheet({ host }: { host: ScheduleHost }) {
  return (
    <Sheet open={host.addingHoliday} onOpenChange={host.setAddingHoliday}>
      <AdaptiveSheetContent title="쉬는 날 추가">
        {host.addingHoliday && <HolidayForm host={host} />}
      </AdaptiveSheetContent>
    </Sheet>
  );
}

function HolidayForm({ host }: { host: ScheduleHost }) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [name, setName] = useState('');
  const [tried, setTried] = useState(false);
  const problem = !from
    ? '시작 날짜를 골라 주세요'
    : to && to < from
      ? '끝 날짜가 시작보다 앞설 수 없어요'
      : null;
  return (
    <form
      className="flex flex-col gap-4 pb-1 pt-2"
      onSubmit={async (event) => {
        event.preventDefault();
        setTried(true);
        if (problem) return;
        const saved = await host.addHoliday({
          from,
          ...(to && to !== from && { to }),
          name: name.trim() || null,
        });
        if (saved) host.setAddingHoliday(false);
      }}
    >
      <FieldGroup>
        <Field orientation="horizontal">
          <FieldLabel>시작</FieldLabel>
          <DatePicker
            label="시작"
            placeholder="선택"
            value={dateOf(from)}
            onChange={(picked) => setFrom(textOf(picked))}
          />
        </Field>
        <Field orientation="horizontal">
          <FieldLabel>끝</FieldLabel>
          <div className="flex items-center gap-2">
            <DatePicker
              label="끝"
              placeholder="하루면 비워요"
              value={dateOf(to)}
              min={dateOf(from)}
              onChange={(picked) => setTo(textOf(picked))}
            />
            {to && (
              <Button
                type="button"
                variant="plain"
                size="icon-sm"
                icon="close"
                aria-label="끝 비우기"
                onClick={() => setTo('')}
              />
            )}
          </div>
        </Field>
        <Field>
          <FieldLabel htmlFor="holiday-name">이름(선택)</FieldLabel>
          <Input
            id="holiday-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={30}
            placeholder="예: 추석 연휴"
            autoComplete="off"
          />
        </Field>
      </FieldGroup>
      <Text as="p" variant="caption" tone="muted">
        쉬는 날에는 모든 반복 일정이 열리지 않고, 확정된 참가자에게 한 번 알려요
      </Text>
      {tried && problem && (
        <Text variant="caption" tone="destructive" role="alert">
          {problem}
        </Text>
      )}
      <Button type="submit" size="lg" block disabled={host.savingHolidays}>
        더하기
      </Button>
    </form>
  );
}

/** 공휴일 불러오기 시트: 활동 기간의 대한민국 공휴일을 골라 쉬는 날로 더한다(이미 쉬는 날인 날은 고를 수 없다) */
export function ImportSheet({ host }: { host: ScheduleHost }) {
  return (
    <Sheet open={host.importing} onOpenChange={host.setImporting}>
      <AdaptiveSheetContent title="공휴일 불러오기" size="large">
        {host.importing && <ImportForm host={host} />}
      </AdaptiveSheetContent>
    </Sheet>
  );
}

function ImportForm({ host }: { host: ScheduleHost }) {
  const taken = (date: string) =>
    host.holidays.some((holiday) => holiday.from <= date && date <= holiday.to);
  const [picked, setPicked] = useState<Set<string> | null>(null);
  // 처음에는 아직 쉬는 날이 아닌 공휴일을 모두 골라 둔다
  const chosen =
    picked ??
    new Set(
      host.candidates
        .filter((item) => !taken(item.date))
        .map((item) => item.date),
    );
  if (host.candidatesLoading)
    return (
      <div className="flex flex-col gap-3 pt-2">
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-6 w-3/5" />
      </div>
    );
  if (host.candidatesFailed)
    return (
      <Text as="p" variant="body" tone="muted" className="py-6 text-center">
        공휴일을 불러오지 못했어요
      </Text>
    );
  if (host.candidates.length === 0)
    return (
      <Text as="p" variant="body" tone="muted" className="py-6 text-center">
        활동 기간에 공휴일이 없어요
      </Text>
    );
  return (
    <div className="flex flex-col gap-4 pb-1 pt-2">
      <Text as="p" variant="caption" tone="muted">
        활동 기간 안의 공휴일이에요. 골라서 더해야 쉬는 날이 되고, 나중에 정해진
        임시 공휴일은 들어 있지 않아요
      </Text>
      <ul className="flex flex-col">
        {host.candidates.map((item) => {
          const already = taken(item.date);
          const id = `holiday-${item.date}`;
          return (
            <li
              key={item.date}
              className="flex items-center gap-3 border-b-[.5px] border-border py-2.5 last:border-b-0"
            >
              <Checkbox
                id={id}
                disabled={already}
                checked={already || chosen.has(item.date)}
                onCheckedChange={(on) => {
                  const next = new Set(chosen);
                  if (on === true) next.add(item.date);
                  else next.delete(item.date);
                  setPicked(next);
                }}
              />
              <label htmlFor={id} className="min-w-0 flex-1">
                <Text as="span" variant="innerTitle" className="block">
                  {item.name}
                </Text>
                <Text as="span" variant="caption" tone="muted">
                  {dateText(item.date)}
                  {already ? ' · 이미 쉬는 날' : ''}
                </Text>
              </label>
            </li>
          );
        })}
      </ul>
      <Button
        size="lg"
        block
        disabled={chosen.size === 0 || host.savingHolidays}
        onClick={async () => {
          const saved = await host.importHolidays(
            host.candidates.filter((item) => chosen.has(item.date)),
          );
          if (saved) host.setImporting(false);
        }}
      >
        {chosen.size > 0 ? `${chosen.size}개 더하기` : '더할 공휴일을 골라요'}
      </Button>
    </div>
  );
}

/**
 * 회차 시트(계약 02 "반복 일정"의 범위): 고른 회차 하나를 "이 일정만" 고치기(제목 · 시각 · 장소 · 접속 링크, 날짜는 옮기지 않는다) ·
 * 원래대로 되돌리기 · "이 일정만 취소" · "이 날부터 나누기". 취소한 회차는 되돌리기만
 */
export function OccurrenceSheet({ host }: { host: ScheduleHost }) {
  const open = host.occurrence;
  return (
    <Sheet
      open={open !== null}
      onOpenChange={(next) => !next && host.setOccurrence(null)}
    >
      <AdaptiveSheetContent
        title={open ? `${dateText(open.row.date)} ${open.schedule.title}` : ''}
        size="large"
      >
        {open && (
          <OccurrenceForm
            key={`${open.schedule.id}:${open.row.date}`}
            host={host}
          />
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}

function OccurrenceForm({ host }: { host: ScheduleHost }) {
  const { schedule, row } = host.occurrence!;
  const saved = (schedule.exceptions ?? []).find(
    (change) => change.date === row.date,
  );
  const timed = schedule.from?.time != null;
  const ends = schedule.to?.time != null;
  const [title, setTitle] = useState(saved?.title ?? '');
  const [fromTime, setFromTime] = useState(
    saved?.fromTime ?? schedule.from?.time ?? '',
  );
  const [toTime, setToTime] = useState(
    saved?.toTime ?? schedule.to?.time ?? '',
  );
  const [place, setPlace] = useState(saved?.place?.name ?? '');
  const [online, setOnline] = useState(saved?.onlineUrl ?? '');
  const [problem, setProblem] = useState<string | null>(null);

  if (row.cancelled)
    return (
      <div className="flex flex-col gap-4 pb-1 pt-2">
        <Text as="p" variant="body" tone="muted">
          취소한 일정이에요. 되돌리면 이 날 다시 열려요
        </Text>
        <Button size="lg" block disabled={host.changing} onClick={host.restore}>
          취소 되돌리기
        </Button>
      </div>
    );

  const input = (): OccurrenceChangeInput | string => {
    const url = withScheme(online.trim());
    if (url && !url.startsWith('https://'))
      return 'https로 시작하는 주소를 넣어 주세요';
    if (timed && ends && schedule.from?.date === schedule.to?.date)
      if (toTime && fromTime && toTime < fromTime)
        return '끝 시각이 시작보다 앞설 수 없어요';
    const change: OccurrenceChangeInput = {
      date: row.date,
      ...(title.trim() &&
        title.trim() !== schedule.title && { title: title.trim() }),
      ...(timed &&
        fromTime &&
        fromTime !== schedule.from?.time && { fromTime }),
      ...(ends && toTime && toTime !== schedule.to?.time && { toTime }),
      ...(place.trim() && { place: { name: place.trim() } }),
      ...(url && { onlineUrl: url }),
    };
    return Object.keys(change).length > 1 ? change : '바꿀 것을 넣어 주세요';
  };

  return (
    <div className="flex flex-col gap-5 pb-1 pt-2">
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          const value = input();
          if (typeof value === 'string') return setProblem(value);
          setProblem(null);
          host.saveChange(value);
        }}
      >
        <Text as="p" variant="caption" tone="muted">
          이 날 하루만 바꿔요. 비운 칸은 반복 일정의 값을 써요
        </Text>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="occurrence-title">제목</FieldLabel>
            <Input
              id="occurrence-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={100}
              placeholder={schedule.title}
              autoComplete="off"
            />
          </Field>
          {timed && (
            <Field orientation="horizontal">
              <FieldLabel>시각</FieldLabel>
              <div className="flex items-center gap-2" onKeyDown={keepEnter}>
                <TimePicker
                  label="시작 시각"
                  value={fromTime || undefined}
                  onChange={setFromTime}
                />
                {ends && (
                  <>
                    <Text as="span" variant="caption" tone="muted">
                      ~
                    </Text>
                    <TimePicker
                      label="끝 시각"
                      value={toTime || undefined}
                      onChange={setToTime}
                    />
                  </>
                )}
              </div>
            </Field>
          )}
          <Field>
            <FieldLabel htmlFor="occurrence-place">장소</FieldLabel>
            <Input
              id="occurrence-place"
              value={place}
              onChange={(event) => setPlace(event.target.value)}
              maxLength={100}
              placeholder={schedule.place?.name ?? '바꿀 때만'}
              autoComplete="off"
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="occurrence-online">접속 링크</FieldLabel>
            <Input
              id="occurrence-online"
              inputMode="url"
              value={online}
              onChange={(event) => setOnline(event.target.value)}
              maxLength={500}
              placeholder="바꿀 때만"
              autoComplete="off"
            />
          </Field>
        </FieldGroup>
        {problem && (
          <Text variant="caption" tone="destructive" role="alert">
            {problem}
          </Text>
        )}
        <Button type="submit" size="lg" block disabled={host.changing}>
          이 일정만 바꾸기
        </Button>
        {row.changed && (
          <Button
            type="button"
            variant="plain"
            disabled={host.changing}
            onClick={host.restore}
          >
            원래대로 되돌리기
          </Button>
        )}
      </form>
      <div className="flex flex-col gap-1 border-t-[.5px] border-border pt-4">
        <Button
          type="button"
          variant="plain"
          className="text-destructive"
          disabled={host.changing}
          onClick={() => host.setConfirming({ kind: 'cancel', schedule, row })}
        >
          이 일정만 취소
        </Button>
        {canSplitAt(schedule, row.date) && (
          <Button
            type="button"
            variant="plain"
            disabled={host.changing}
            onClick={() => host.setConfirming({ kind: 'split', schedule, row })}
          >
            이 날부터 나누기
          </Button>
        )}
      </div>
    </div>
  );
}
