'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authorizedFetch, useSession } from '@/entities/session';
import type { Participant } from '../model/types';

// 개설자의 신청자 보기 · 결정(docs/api/participation.md "앱 참여 신청"). participant.view · participant.decide

const participantsKey = (activityId: string, userId: string | null) => [
  'participants',
  activityId,
  userId,
];
const participantsPath = (activityId: string) =>
  `/v1/activities/${encodeURIComponent(activityId)}/participants` as const;

/** 신청자 목록(신청 순, 쪽 없음). 서버는 확인을 기다리는 참여 확인 요청을 기본으로 빼므로 includeConfirmationRequests=true로 받아 화면이 따로 가른다. 로그인했을 때만(그리고 enabled일 때만) 부른다 */
export function useParticipants(activityId: string, { enabled = true } = {}) {
  const userId = useSession((state) => state.user?.id ?? null);
  return useQuery({
    queryKey: participantsKey(activityId, userId),
    queryFn: async () =>
      (
        await authorizedFetch<{ items: Participant[] }>(
          `${participantsPath(activityId)}?includeConfirmationRequests=true`,
        )
      ).items,
    enabled: enabled && userId !== null,
  });
}

/**
 * 승인 · 거절(내보내기도 거절이다, PUT …/participants/{userId}/approval). 대기로 되돌리기는 없다.
 * 정원이 차 있으면 승인은 409 FULL. 끝나면 목록을 다시 받는다
 */
export function useDecide(activityId: string) {
  const userId = useSession((state) => state.user?.id ?? null);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      participantId,
      status,
    }: {
      participantId: string;
      status: 'APPROVED' | 'REJECTED';
    }) =>
      authorizedFetch<void>(
        `${participantsPath(activityId)}/${encodeURIComponent(participantId)}/approval`,
        { method: 'PUT', body: { status } },
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: participantsKey(activityId, userId),
      }),
  });
}

/**
 * 참여 확인 요청 확인 · 거절(PUT /v1/activities/{id}/confirmation-requests/{userId} {status, completed}, participant.decide, 서버 "지난 활동 추가").
 * 확인하면 확정된 참가자가 되고 completed(빼면 요청한 수료 그대로)가 true이고 이벤트가 아니면 호스트 수료 표시가 붙는다. 거절하면 수료 표시를 지운다. 확인 ↔ 거절은 오갈 수 있다.
 * 참여 확인 요청이 아니거나 그 사람이 탈퇴했으면 404 CONFIRMATION_REQUEST_NOT_FOUND. 끝나면 신청자 목록을 다시 받는다
 */
export function useDecideConfirmation(activityId: string) {
  const userId = useSession((state) => state.user?.id ?? null);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      participantId,
      status,
      completed,
    }: {
      participantId: string;
      status: 'APPROVED' | 'REJECTED';
      completed?: boolean;
    }) =>
      authorizedFetch<Participant>(
        `/v1/activities/${encodeURIComponent(activityId)}/confirmation-requests/${encodeURIComponent(participantId)}`,
        {
          method: 'PUT',
          body: { status, ...(completed !== undefined && { completed }) },
        },
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: participantsKey(activityId, userId),
      }),
  });
}
