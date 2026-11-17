'use client';

import { useState, type FormEvent } from 'react';
import { toast } from '@dearby/design-system';
import { useUpdateActivity, type ActivityRecord } from '@/entities/activity';
import { ApiError, errorMessage } from '@/shared/api';
import type { MomentValue } from '../lib/activity-body';
import {
  editBodyOf,
  editProblemOf,
  editValuesOf,
  newGroup,
  type EditValues,
  type GroupValue,
} from '../lib/edit-body';
import { blankSchedule, type Phase, type ScheduleValue } from '../lib/schedule';

/** 고치기에서만 나는 409의 문장(docs/api/activity.md "오류"). 그 밖은 서버 문장 */
const CONFLICTS: Record<string, string> = {
  ACTIVITY_NAME_TAKEN: '이 프로그램에 같은 이름의 회차가 있어요',
  SCHEDULE_IN_USE:
    '선발 결과를 남긴 사람이 있는 일정은 지우거나 다른 일정으로 바꿀 수 없어요',
  STATUS_OPTION_IN_USE: '고른 사람이 있는 선발 결과 선택지는 바꿀 수 없어요',
  HAS_APPLICATIONS: '신청이 들어온 활동은 참여 방식을 바꿀 수 없어요',
  STAGE_IN_USE: '결과를 정한 지원자가 있는 선발 단계는 지울 수 없어요',
};

const failText = (error: unknown) => {
  if (error instanceof ApiError) {
    if (error.code && CONFLICTS[error.code]) return CONFLICTS[error.code];
    if (error.status === 403)
      return '활동을 고칠 수 있는 사람만 바꿀 수 있어요';
  }
  return errorMessage(error, '저장하지 못했어요. 다시 시도해 주세요');
};

/**
 * 활동 고치기 폼(PUT /v1/activities/{id}): 만들기 폼의 칸(이름 · 일정 · 모집 · 장소 · 참여)에 소개(자격 · 참여비 · 혜택 · 공식 안내)와
 * 구분 · 트랙, 일정의 대상 트랙 · 선발 단계를 더했다. 저장은 받은 활동 위에 고친 칸만 바꿔 통째로 보낸다(lib/edit-body)
 */
export function useEditActivityForm({
  activity,
  onSaved,
}: {
  activity: ActivityRecord;
  onSaved: (activity: ActivityRecord) => void;
}) {
  const [initial] = useState(() => editValuesOf(activity));
  const [values, setValues] = useState(initial);
  const update = useUpdateActivity(activity.id);
  const set = <K extends keyof EditValues>(key: K, value: EditValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));
  const problem = editProblemOf(activity, values);
  const [recruiting, setRecruiting] = useState(false);
  const [editing, setEditing] = useState<{
    value: ScheduleValue;
    isNew: boolean;
  } | null>(null);
  const [grouping, setGrouping] = useState<{
    value: GroupValue;
    isNew: boolean;
  } | null>(null);
  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (problem || update.isPending) return;
    update.mutate(editBodyOf(activity, values), {
      onSuccess: (saved) => {
        toast('활동을 고쳤어요');
        onSaved(saved);
      },
    });
  };
  return {
    activity,
    values,
    set,
    problem,
    unsaved: JSON.stringify(values) !== JSON.stringify(initial),
    saving: update.isPending,
    error: update.error ? failText(update.error) : null,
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
      setEditing({
        value: { ...blankSchedule(phase), targets: [], stage: null },
        isNew: true,
      }),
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
    grouping,
    addGroup: () => setGrouping({ value: newGroup(), isNew: true }),
    editGroup: (value: GroupValue) => setGrouping({ value, isNew: false }),
    closeGroup: () => setGrouping(null),
    saveGroup: (value: GroupValue) => {
      set(
        'groups',
        grouping?.isNew
          ? [...values.groups, value]
          : values.groups.map((item) =>
              item.key === value.key ? value : item,
            ),
      );
      setGrouping(null);
    },
    removeGroup: (key: string) => {
      set(
        'groups',
        values.groups.filter((item) => item.key !== key),
      );
      setGrouping(null);
    },
  };
}

export type EditActivityForm = ReturnType<typeof useEditActivityForm>;
