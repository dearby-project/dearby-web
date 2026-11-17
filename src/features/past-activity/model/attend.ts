'use client';

import { useState } from 'react';
import { toast } from '@dearby/design-system';
import type { ActivitySummary } from '@/entities/activity';
import {
  useAttend,
  useRemoveMine,
  useUnattend,
  type MyActivity,
} from '@/entities/participation';
import { ApiError, errorMessage } from '@/shared/api';

/** "참여했어요" 실패 문장(서버 participation.md "참여했어요"의 409들) */
function attendMessage(error: unknown) {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'USE_APPLICATION':
        return '지금 모집 중인 활동이에요. 활동 화면에서 참여 신청을 해 주세요';
      case 'APPLICATION_EXISTS':
        return '이미 신청한 활동이에요. 신청이 결정된 뒤에 남길 수 있어요';
      case 'APPLICATION_REJECTED':
        return '거절된 신청이 있어 남길 수 없어요';
      case 'NOT_PROGRAM':
        return '이벤트에는 수료가 없어요';
      case 'APP_JOIN_ACTIVITY':
        return '호스트가 연 활동이에요. 요청 거두기로 지워 주세요';
    }
    if (error.status === 404) return '활동을 찾지 못했어요';
  }
  return errorMessage(error, '남기지 못했어요. 다시 시도해 주세요');
}

/** 이 활동에 내가 남긴 기록의 모양: 어떤 버튼이 맞는지 정한다 */
export type AttendState =
  /** 아직 남기지 않았다(찜 · 캘린더에만 담은 것도 여기) */
  | 'NONE'
  /** 수집한 활동에 "참여했어요"를 눌러 남긴 참가 확정(수료를 바꾸거나 거둘 수 있다) */
  | 'RECORDED'
  /** 호스트가 연 활동에 낸 참여 확인 요청, 호스트가 확인하기 전 */
  | 'WAITING'
  /** 호스트가 거절한 참여 확인 요청 */
  | 'DECLINED'
  /** 신청해서 정해진 참가 기록(여기서 바꾸지 않는다) */
  | 'JOINED';

export function attendStateOf(mine: MyActivity | undefined): AttendState {
  if (!mine) return 'NONE';
  if (mine.confirmationRequest)
    return mine.approvalStatus === 'REJECTED'
      ? 'DECLINED'
      : mine.approvalStatus === 'APPROVED'
        ? 'JOINED'
        : 'WAITING';
  if (mine.attendedAt) return 'RECORDED';
  // 앱 참여 신청(승인 상태가 있는 기록)은 호스트가 정한 것이라 여기서 바꾸지 않는다. 바깥 신청의 지원함 · 찜은 "참여했어요"로 참가 확정이 된다
  return mine.approvalStatus !== null ? 'JOINED' : 'NONE';
}

/**
 * 고른 활동에 "참여했어요"(수료 여부와 함께) · 수료 바꾸기 · 거두기. 응답이 호스트 확인 요청이면 그렇게 알린다.
 * 끝나면 onDone(시트를 닫는다)
 */
export function useAttendFlow(
  activity: ActivitySummary,
  mine: MyActivity | undefined,
  onDone: () => void,
) {
  const attend = useAttend();
  const unattend = useUnattend();
  const removeMine = useRemoveMine();
  const state = attendStateOf(mine);
  const [completed, setCompleted] = useState(
    mine?.completion !== null && mine?.completion !== undefined
      ? true
      : (mine?.requestedCompletion ?? false),
  );
  const event = activity.program.mode === 'EVENT';
  const error = attend.error ?? unattend.error ?? removeMine.error;
  const reset = () => {
    attend.reset();
    unattend.reset();
    removeMine.reset();
  };
  return {
    state,
    event,
    completed,
    setCompleted,
    pending: attend.isPending || unattend.isPending || removeMine.isPending,
    error: error ? attendMessage(error) : undefined,
    /** 호스트 확인 요청이면 true */
    attend: () => {
      reset();
      attend.mutate(
        { activityId: activity.id, completed: !event && completed },
        {
          onSuccess: (result) => {
            toast(
              result.confirmationRequest
                ? '호스트에게 참여 확인을 요청했어요'
                : '활동 기록에 남겼어요',
            );
            onDone();
          },
        },
      );
    },
    /** 참여했어요 거두기. 호스트가 연 활동의 요청은 내 활동에서 빼기다 */
    undo: () => {
      reset();
      const done = () => {
        toast(state === 'RECORDED' ? '기록을 지웠어요' : '요청을 거뒀어요');
        onDone();
      };
      if (state === 'RECORDED')
        unattend.mutate(activity.id, { onSuccess: done });
      else removeMine.mutate(activity.id, { onSuccess: done });
    },
  };
}
