'use client';

import { useState, type FormEvent } from 'react';
import { useCreateActivity, type ActivityRecord } from '@/entities/activity';
import { errorMessage } from '@/shared/api';
import {
  bodyOf,
  initialValues,
  problemOf,
  type ActivityValues,
  type MomentValue,
} from '../lib/activity-body';
import { blankSchedule, type Phase, type ScheduleValue } from '../lib/schedule';

/**
 * 활동(회차) 만들기 폼(시안 ㉙-c · L②-e의 이름 · 참여 묶음). source가 있으면 새 회차 열기의 복제(lib/activity-body의 initialValues).
 * 일정은 시트로 더하고 고친다(#123). 앱 참여(바로 참여 · 개설자 승인)는 모집 마감이 있어야 신청을 받아 그 전에는 열기를 막는다
 */
export function useActivityForm({
  programId,
  source,
  withCapacity,
  withSchedules,
  onSaved,
}: {
  programId: string;
  source?: ActivityRecord;
  withCapacity?: boolean;
  withSchedules?: boolean;
  onSaved: (activity: ActivityRecord) => void;
}) {
  const [initial] = useState(() =>
    initialValues(source, { withCapacity, withSchedules }),
  );
  const [values, setValues] = useState(initial);
  const create = useCreateActivity();
  const set = <K extends keyof ActivityValues>(
    key: K,
    value: ActivityValues[K],
  ) => setValues((current) => ({ ...current, [key]: value }));
  const problem = problemOf(values);
  // 일정 시트에서 고치는 일정. 새 일정은 아직 목록에 없다
  // 모집 시트(선발 과정 맨 위 모집 줄, #196)
  const [recruiting, setRecruiting] = useState(false);
  const [editing, setEditing] = useState<{
    value: ScheduleValue;
    isNew: boolean;
  } | null>(null);
  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (problem || create.isPending) return;
    create.mutate(bodyOf(programId, values), { onSuccess: onSaved });
  };
  return {
    values,
    set,
    problem,
    unsaved: JSON.stringify(values) !== JSON.stringify(initial),
    saving: create.isPending,
    error: create.error
      ? errorMessage(create.error, '열지 못했어요. 다시 시도해 주세요')
      : null,
    submit,
    recruiting,
    setRecruiting,
    saveRecruitment: (from: MomentValue, to: MomentValue) => {
      setValues((current) => ({
        ...current,
        recruitFrom: from,
        recruitTo: to,
      }));
      setRecruiting(false);
    },
    editing,
    addSchedule: (phase: Phase) =>
      setEditing({ value: blankSchedule(phase), isNew: true }),
    editSchedule: (value: ScheduleValue) => setEditing({ value, isNew: false }),
    closeSchedule: () => setEditing(null),
    saveSchedule: (value: ScheduleValue) => {
      set(
        'schedules',
        editing?.isNew
          ? [...values.schedules, value]
          : values.schedules.map((item) =>
              item.key === value.key ? value : item,
            ),
      );
      setEditing(null);
    },
    removeSchedule: (key: string) => {
      set(
        'schedules',
        values.schedules.filter((item) => item.key !== key),
      );
      setEditing(null);
    },
  };
}

export type ActivityForm = ReturnType<typeof useActivityForm>;
