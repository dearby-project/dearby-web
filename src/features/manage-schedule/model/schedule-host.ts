'use client';

import { useState } from 'react';
import { toast } from '@dearby/design-system';
import {
  dayKeyAt,
  nowMinute,
  useActivityHolidays,
  useChangeOccurrence,
  useHolidayCandidates,
  useRestoreOccurrence,
  useSaveHolidays,
  useSetMakeup,
  useSplitSchedule,
  type ActivityRecord,
  type Holiday,
  type HolidayInput,
  type OccurrenceChangeInput,
  type Schedule,
} from '@/entities/activity';
import { ApiError, errorMessage } from '@/shared/api';
import { useNow } from '@/shared/lib';
import { hostSchedules, type OccurrenceRow } from '../lib/schedule-host';

/** 열린 회차 시트: 그 일정과 회차 */
export type OpenOccurrence = { schedule: Schedule; row: OccurrenceRow };

/** 한 번 더 묻는 일: 이 일정만 취소 · 이 일정부터 나누기 */
export type Confirming = { kind: 'cancel' | 'split' } & OpenOccurrence;

/** 실패 문장(서버의 안내가 있으면 그것) */
function failText(error: unknown, fallback: string) {
  if (error instanceof ApiError && error.status === 403)
    return '활동을 고칠 수 있는 사람만 바꿀 수 있어요';
  return errorMessage(error, fallback);
}

const toInput = ({ id, from, to, name }: Holiday): HolidayInput => ({
  id,
  from,
  to,
  name,
});

/**
 * 호스트의 일정 바꾸기(쉬는 날 · 반복 회차 예외 · 보강, 서버 #262): 활동 본문 PUT과 따로 저장하며 바꿀 때마다 바로 보낸다.
 * - 쉬는 날: 더하기 · 지우기 · 공휴일 불러오기(고른 것을 더한다)는 목록 전체를 PUT
 * - 회차: "이 일정만" 고치기 · 취소(확정된 참가자에게 알림), 되돌리기, "이 일정부터" 나누기
 * - 보강: 반복이 아닌 일정마다 스위치
 */
export function useScheduleHost(activity: ActivityRecord) {
  const id = activity.id;
  const today = dayKeyAt(nowMinute(useNow(60_000)));
  const holidays = useActivityHolidays(id);
  const saveHolidays = useSaveHolidays(id);
  const [importing, setImporting] = useState(false);
  const candidates = useHolidayCandidates(id, { enabled: importing });
  const change = useChangeOccurrence(id);
  const restore = useRestoreOccurrence(id);
  const split = useSplitSchedule(id);
  const makeup = useSetMakeup(id);
  const [addingHoliday, setAddingHoliday] = useState(false);
  const [occurrence, setOccurrence] = useState<OpenOccurrence | null>(null);
  const [confirming, setConfirming] = useState<Confirming | null>(null);
  // 화면은 시작 날짜 순으로(서버는 저장한 순서대로 준다)
  const list = [...(holidays.data?.holidays ?? [])].sort((a, b) =>
    a.from.localeCompare(b.from),
  );

  const putHolidays = (next: HolidayInput[], done: string) =>
    saveHolidays.mutateAsync(next).then(
      () => {
        toast(done);
        return true;
      },
      (error: unknown) => {
        toast(failText(error, '쉬는 날을 저장하지 못했어요'));
        return false;
      },
    );

  const schedules = hostSchedules(activity);
  return {
    today,
    loading: holidays.isPending,
    failed: holidays.isError,
    retry: () => void holidays.refetch(),
    holidays: list,
    overlaps: holidays.data?.overlaps ?? [],
    repeating: schedules.filter(({ schedule }) => schedule.repeat),
    single: schedules.filter(({ schedule }) => !schedule.repeat),
    savingHolidays: saveHolidays.isPending,
    addingHoliday,
    setAddingHoliday,
    addHoliday: (holiday: HolidayInput) =>
      putHolidays(
        [...list.map(toInput), holiday],
        '쉬는 날을 더했어요. 그날 반복 일정은 열리지 않아요',
      ),
    removeHoliday: (holidayId: string) =>
      void putHolidays(
        list.filter((item) => item.id !== holidayId).map(toInput),
        '쉬는 날을 지웠어요. 그날 반복 일정이 다시 열려요',
      ),
    importing,
    setImporting,
    candidates: candidates.data ?? [],
    candidatesLoading: candidates.isPending,
    candidatesFailed: candidates.isError,
    importHolidays: (picked: { date: string; name: string }[]) =>
      putHolidays(
        [
          ...list.map(toInput),
          ...picked.map((item) => ({ from: item.date, name: item.name })),
        ],
        `공휴일 ${picked.length}개를 쉬는 날로 더했어요`,
      ),
    occurrence,
    setOccurrence,
    changing: change.isPending || restore.isPending || split.isPending,
    /** "이 일정만" 고치기. 되면 시트를 닫는다 */
    saveChange: (input: OccurrenceChangeInput) => {
      if (!occurrence) return;
      change.mutate(
        { scheduleId: occurrence.schedule.id, change: input },
        {
          onSuccess: () => {
            setOccurrence(null);
            toast('이 일정만 바꿨어요');
          },
          onError: (error) =>
            toast(failText(error, '바꾸지 못했어요. 다시 시도해 주세요')),
        },
      );
    },
    /** 고치거나 취소한 회차를 규칙대로 되돌린다 */
    restore: () => {
      if (!occurrence) return;
      restore.mutate(
        { scheduleId: occurrence.schedule.id, date: occurrence.row.date },
        {
          onSuccess: () => {
            setOccurrence(null);
            toast('원래 일정으로 되돌렸어요');
          },
          onError: (error) =>
            toast(failText(error, '되돌리지 못했어요. 다시 시도해 주세요')),
        },
      );
    },
    confirming,
    setConfirming,
    /** 묻고 난 뒤: 취소(cancelled) 또는 나누기 */
    confirm: () => {
      if (!confirming) return;
      const { kind, schedule, row } = confirming;
      const done = {
        onSuccess: () => {
          setConfirming(null);
          setOccurrence(null);
          toast(
            kind === 'cancel'
              ? '이 일정을 취소했어요. 확정된 참가자에게 알렸어요'
              : '이 날부터 새 반복 일정으로 나눴어요. 시각 · 요일은 ⋯ › 활동 고치기에서 바꿔요',
          );
        },
        onError: (error: unknown) => {
          setConfirming(null);
          toast(failText(error, '하지 못했어요. 다시 시도해 주세요'));
        },
      };
      if (kind === 'cancel')
        change.mutate(
          {
            scheduleId: schedule.id,
            change: { date: row.date, cancelled: true },
          },
          done,
        );
      else split.mutate({ scheduleId: schedule.id, date: row.date }, done);
    },
    togglingMakeup: makeup.isPending ? makeup.variables?.scheduleId : null,
    setMakeup: (schedule: Schedule, on: boolean) =>
      makeup.mutate(
        { scheduleId: schedule.id, on },
        {
          onSuccess: () =>
            toast(on ? '보강으로 표시했어요' : '보강 표시를 뗐어요'),
          onError: (error) =>
            toast(failText(error, '바꾸지 못했어요. 다시 시도해 주세요')),
        },
      ),
  };
}

export type ScheduleHost = ReturnType<typeof useScheduleHost>;
