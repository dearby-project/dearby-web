'use client';

import { toast } from '@dearby/design-system';
import {
  joinsInApp,
  useActivityPermissions,
  useCloseActivity,
  type ActivityRecord,
} from '@/entities/activity';
import { useParticipants } from '@/entities/participation';
import { errorMessage } from '@/shared/api';

/**
 * 회차 상세의 개설자 보기(시안 ㉙-d ⋯, 받는 동안은 activity가 없다): activity.edit이 있으면 모집 닫기 · 다시 열기
 * (PUT · DELETE /v1/activities/{id}/closed, 다시 열 수 있어 묻지 않고 바로 하고 토스트로 알린다).
 * 앱 참여 활동에서 participant.view가 있으면 참여자 화면으로 가는 메뉴와, 정원 줄에 쓸 승인된 수(#127 "n / m명")
 */
export function useActivityHost(activity: ActivityRecord | undefined) {
  const id = activity?.id ?? '';
  const { data } = useActivityPermissions(id);
  const permissions = data?.permissions ?? [];
  const canView =
    activity !== undefined &&
    joinsInApp(activity) &&
    permissions.includes('participant.view');
  const participants = useParticipants(id, { enabled: canView });
  const close = useCloseActivity(id);
  const closed = activity?.closedAt != null;
  return {
    canEdit: permissions.includes('activity.edit'),
    canViewParticipants: canView,
    approved: participants.data?.filter(
      (participant) => participant.approvalStatus === 'APPROVED',
    ).length,
    closed,
    toggling: close.isPending,
    toggleClosed: () =>
      close.mutate(!closed, {
        onSuccess: () =>
          toast(closed ? '모집을 다시 열었어요' : '모집을 닫았어요'),
        onError: (error) =>
          toast(errorMessage(error, '바꾸지 못했어요. 다시 시도해 주세요')),
      }),
  };
}

export type ActivityHost = ReturnType<typeof useActivityHost>;
