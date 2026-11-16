'use client';

import { useState } from 'react';
import { toast } from '@dearby/design-system';
import { joinsInApp, type ActivityRecord } from '@/entities/activity';
import {
  useMyActivity,
  useRecordCompletion,
  useRecordStage,
} from '@/entities/participation';
import { useSession } from '@/entities/session';
import { ApiError, errorMessage } from '@/shared/api';

/** 기록 실패 문장 */
function recordMessage(error: unknown) {
  if (error instanceof ApiError)
    switch (error.code) {
      case 'NOT_APPLIED':
        return '지원함에 담은 활동만 결과를 남길 수 있어요';
      case 'STAGE_NOT_IN_MY_SCHEDULES':
        return '지금 고른 트랙에 없는 단계예요';
      case 'NOT_PARTICIPANT':
        return '모든 단계를 합격으로 남긴 뒤에 수료를 기록할 수 있어요';
      case 'NOT_PROGRAM':
        return '이벤트에는 수료가 없어요';
    }
  return errorMessage(error, '남기지 못했어요. 다시 시도해 주세요');
}

/**
 * 바깥에서 신청한 활동(수집한 활동, joinMode EXTERNAL)의 본인 기록(계약 02 "외부에서 수집한 활동", 서버 "단계 기록" · "수료"):
 * 지원함으로 담았으면 선발 단계마다 합격 · 불합격(그 일정의 상태 선택지)을 남기고, 참가자가 되면 수료를 남긴다.
 * 주최 측 확인이 아니라 본인이 남긴 것이라 "본인이 기록함"을 붙인다. 앱 참여 활동은 개설자가 정해 여기서 다루지 않는다
 */
export function useMyRecord(activity: ActivityRecord) {
  const signedIn = useSession((state) => state.status === 'signedIn');
  const external = !joinsInApp(activity);
  const mine = useMyActivity(activity.id, { enabled: external && signedIn });
  const stage = useRecordStage(activity.id);
  const completion = useRecordCompletion(activity.id);
  const [editingId, setEditingId] = useState<string | null>(null);

  const data = mine.data;
  const applied = external && data?.saveType === 'APPLIED';
  const stages = applied
    ? data.resolved.schedules.filter(
        (schedule) => (schedule.statusOptions?.length ?? 0) > 0,
      )
    : [];
  // 참가자(선발을 모두 통과로 남김): 대기 중 · 참여 중, 또는 기간이 끝난 끝남
  const participant =
    applied &&
    (data.status === 'WAITING' ||
      data.status === 'PARTICIPATING' ||
      (data.status === 'ENDED' && data.endReason === 'PERIOD_OVER'));
  const canComplete = participant && activity.program.mode !== 'EVENT';

  return {
    /** 그릴 것이 있는지(지원함으로 담은 바깥 활동이고 남길 단계나 수료가 있다) */
    shown: stages.length > 0 || canComplete,
    stages,
    canComplete,
    completion: data?.completion ?? null,
    editing: stages.find((schedule) => schedule.id === editingId),
    edit: (scheduleId: string | null) => {
      stage.reset();
      setEditingId(scheduleId);
    },
    recording: stage.isPending,
    recordError: stage.error ? recordMessage(stage.error) : undefined,
    record: (scheduleId: string, optionId: string | null) =>
      stage.mutate(
        { scheduleId, optionId },
        { onSuccess: () => setEditingId(null) },
      ),
    completing: completion.isPending,
    complete: (done: boolean) =>
      completion.mutate(done, {
        onSuccess: () =>
          toast(done ? '수료를 남겼어요' : '수료 기록을 지웠어요'),
        onError: (error) => toast(recordMessage(error)),
      }),
  };
}

export type MyRecord = ReturnType<typeof useMyRecord>;
