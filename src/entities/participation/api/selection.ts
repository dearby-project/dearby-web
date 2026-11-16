'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authorizedFetch, useSession } from '@/entities/session';
import { ApiError } from '@/shared/api';
import type {
  AnnouncePreview,
  AnnounceResult,
  ResultNotice,
  SelectionSetting,
  StageMark,
} from '../model/types';

// 호스트의 선발 결과(docs/api/participation.md "선발 결과 발표", 서버 #255 · V60)

const useUserId = () => useSession((state) => state.user?.id ?? null);
const activityPath = (activityId: string) =>
  `/v1/activities/${encodeURIComponent(activityId)}` as const;
const selectionKey = (activityId: string, userId: string | null) => [
  'selection',
  activityId,
  userId,
];

/** 결과를 알리는 방식과 단계. participant.view · participant.decide · activity.edit 가운데 하나가 있어야 한다 */
export function useSelectionSetting(
  activityId: string,
  { enabled = true } = {},
) {
  const userId = useUserId();
  return useQuery({
    queryKey: selectionKey(activityId, userId),
    queryFn: () =>
      authorizedFetch<SelectionSetting>(
        `${activityPath(activityId)}/selection`,
      ),
    enabled: enabled && userId !== null,
  });
}

/** 방식 바꾸기(PUT …/selection, activity.edit). 응답을 기다리지 않고 바로 그린다 */
export function useSetResultNotice(activityId: string) {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const key = selectionKey(activityId, userId);
  return useMutation({
    mutationFn: (resultNotice: ResultNotice) =>
      authorizedFetch<SelectionSetting>(
        `${activityPath(activityId)}/selection`,
        {
          method: 'PUT',
          body: { resultNotice },
        },
      ),
    onMutate: (resultNotice) => {
      const before = queryClient.getQueryData<SelectionSetting>(key);
      if (before) queryClient.setQueryData(key, { ...before, resultNotice });
      return { before };
    },
    onError: (_error, _value, context) =>
      context?.before && queryClient.setQueryData(key, context.before),
    onSuccess: (setting) => {
      // 옛 서버가 본문 없이 답하면 낙관적으로 바꾼 값을 둔다
      if (setting) queryClient.setQueryData(key, setting);
    },
  });
}

/**
 * 단계 표시(PUT …/selection-marks, participant.decide): 여러 명을 한 번에 통과 · 탈락 · 지우기(null).
 * 대기 중이고 그 단계에 있는 사람만 된다(한 사람이라도 아니면 409 NOT_AT_STAGE, 아무것도 바뀌지 않는다). 끝나면 신청자 목록을 다시 받는다
 */
export function useMarkStage(activityId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      stageId,
      userIds,
      outcome,
    }: {
      stageId: string | null;
      userIds: string[];
      outcome: StageMark | null;
    }) =>
      authorizedFetch<unknown>(`${activityPath(activityId)}/selection-marks`, {
        method: 'PUT',
        body: {
          stageId,
          marks: userIds.map((userId) => ({ userId, outcome })),
        },
      }),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ['participants', activityId] }),
  });
}

/**
 * 발표(POST …/selection-announcements, participant.decide): 그 단계에서 표시한 사람만 반영한다(합격은 다음 단계 · 마지막이면 확정, 불합격은 거절).
 * trackIds를 넣으면 그 트랙의 지원자만. 확정이 정원을 넘으면 409 FULL이고 아무것도 발표하지 않는다
 */
export function useAnnounce(activityId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      stageId,
      trackIds,
    }: {
      stageId: string | null;
      trackIds: string[];
    }) =>
      authorizedFetch<AnnounceResult>(
        `${activityPath(activityId)}/selection-announcements`,
        { method: 'POST', body: { stageId, trackIds } },
      ),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ['participants', activityId] }),
  });
}

/**
 * 수료 표시 · 지우기(PUT · DELETE …/participants/{userId}/completion, participant.decide). 확정된 사람만(409 NOT_CONFIRMED),
 * 활동 기간이 시작한 뒤만(409 PROGRAM_NOT_STARTED), 이벤트에는 없다(409 NOT_PROGRAM). 끝나면 신청자 목록을 다시 받는다
 */
export function useSetCompletion(activityId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, done }: { userId: string; done: boolean }) =>
      authorizedFetch<unknown>(
        `${activityPath(activityId)}/participants/${encodeURIComponent(userId)}/completion`,
        { method: done ? 'PUT' : 'DELETE' },
      ),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ['participants', activityId] }),
  });
}

/** 한꺼번에 수료 표시(POST …/completions). userIds를 비우면 확정된 참가자 전원이다. 응답은 바꾼 사람들 */
export function useCompleteAll(activityId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userIds: string[]) =>
      authorizedFetch<{ totalCount: number }>(
        `${activityPath(activityId)}/completions`,
        { method: 'POST', body: { userIds } },
      ),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ['participants', activityId] }),
  });
}

/**
 * 발표 미리 보기(GET …/selection-announcement-preview?stageId=&trackIds=, #259): 발표하면 다음 단계로 · 확정 · 거절될 수와 정원.
 * 트랙마다 건너뛰는 단계가 달라 화면이 세면 어긋나므로 이 값을 쓴다. 없는 서버(404)면 null이고 화면이 센 수로 되돌아간다.
 * 표시를 바꾸면(신청자 목록을 다시 받을 때) 함께 다시 받는다
 */
export function useAnnouncePreview(
  activityId: string,
  stageId: string | null,
  trackIds: string[],
  { enabled = true } = {},
) {
  return useQuery({
    queryKey: [
      'participants',
      activityId,
      'preview',
      stageId,
      trackIds.join(','),
    ],
    queryFn: async () => {
      const query = new URLSearchParams();
      if (stageId) query.set('stageId', stageId);
      if (trackIds.length > 0) query.set('trackIds', trackIds.join(','));
      try {
        return await authorizedFetch<AnnouncePreview>(
          `${activityPath(activityId)}/selection-announcement-preview?${query}`,
        );
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
    enabled,
    staleTime: 0,
  });
}
