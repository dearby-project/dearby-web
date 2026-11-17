'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authorizedFetch, useSession } from '@/entities/session';
import type {
  MyActivity,
  PastActivityRequest,
  PastActivityValues,
  PersonalActivity,
} from '../model/types';

// 지난 활동 추가(docs/api/participation.md "지난 활동 추가"): "참여했어요" · 등록 요청과 개인 기록 · 호스트의 참여 확인

const useUserId = () => useSession((state) => state.user?.id ?? null);
const requestsPath = '/v1/past-activity-requests';
const attendancePath = (activityId: string) =>
  `/v1/my-activities/${encodeURIComponent(activityId)}/attendance` as const;

/** 내 활동 · 프로필 활동 기록 · 활동 상세의 내 기록이 모두 바뀔 수 있어 한꺼번에 다시 받는다 */
function useRefreshMine() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['my-activities'] }),
      queryClient.invalidateQueries({ queryKey: ['past-activity-requests'] }),
    ]);
}

/**
 * "참여했어요"(PUT /v1/my-activities/{id}/attendance {completed, trackIds?}): 바깥 신청(수집한) 활동이면 참가 확정과 본인 수료로 남고,
 * 호스트가 연 활동이면 호스트에게 참여 확인 요청을 낸다(응답의 confirmationRequest · approvalStatus PENDING, "확인 기다리는 중").
 * 모집 중인 활동은 409 USE_APPLICATION(신청으로), 대기 신청이 있으면 409 APPLICATION_EXISTS, 거절된 신청 · 요청이 있으면 409 APPLICATION_REJECTED, 이벤트에 수료는 409 NOT_PROGRAM
 */
export function useAttend() {
  const refresh = useRefreshMine();
  return useMutation({
    mutationFn: ({
      activityId,
      completed,
    }: {
      activityId: string;
      completed: boolean;
    }) =>
      authorizedFetch<MyActivity>(attendancePath(activityId), {
        method: 'PUT',
        body: { completed },
      }),
    onSuccess: refresh,
  });
}

/** "참여했어요" 거두기(DELETE …/attendance): 수집한 활동의 참가 확정과 본인 수료를 지운다. 호스트가 연 활동이면 409 APP_JOIN_ACTIVITY(그때는 내 활동에서 빼기) */
export function useUnattend() {
  const refresh = useRefreshMine();
  return useMutation({
    mutationFn: (activityId: string) =>
      authorizedFetch<MyActivity>(attendancePath(activityId), {
        method: 'DELETE',
      }),
    onSuccess: refresh,
  });
}

/** 내 활동에서 빼기(DELETE /v1/my-activities/{id}): 호스트에게 낸 참여 확인 요청을 거둘 때도 쓴다. 담지 않았어도 204 */
export function useRemoveMine() {
  const refresh = useRefreshMine();
  return useMutation({
    mutationFn: (activityId: string) =>
      authorizedFetch<void>(
        `/v1/my-activities/${encodeURIComponent(activityId)}`,
        { method: 'DELETE' },
      ),
    onSuccess: refresh,
  });
}

/** 내가 낸 등록 요청(GET /v1/past-activity-requests/me): 이어진 것 · 반려된 것까지 최근에 적은 순 */
export function useMyPastRequests({ enabled = true } = {}) {
  const userId = useUserId();
  return useQuery({
    queryKey: ['past-activity-requests', 'me', userId],
    queryFn: async () =>
      (
        await authorizedFetch<{ items: PastActivityRequest[] }>(
          `${requestsPath}/me`,
        )
      ).items,
    enabled: enabled && userId !== null,
  });
}

/**
 * 등록 요청 적기 · 고치기(POST /v1/past-activity-requests · PUT …/{id}, 같은 본문). 응답은 개인 기록이다.
 * 고치기는 활동에 이어지지 않은 내 요청만(이어졌으면 409 PAST_ACTIVITY_LINKED, 없으면 404 PAST_ACTIVITY_NOT_FOUND). 이벤트 종류에 수료는 400 completed
 */
export function useSavePastRequest() {
  const refresh = useRefreshMine();
  return useMutation({
    mutationFn: ({ id, values }: { id?: string; values: PastActivityValues }) =>
      authorizedFetch<PersonalActivity>(
        id ? `${requestsPath}/${encodeURIComponent(id)}` : requestsPath,
        { method: id ? 'PUT' : 'POST', body: values },
      ),
    onSuccess: refresh,
  });
}

/** 개인 기록 지우기(DELETE /v1/past-activity-requests/{id}, 없어도 204). 이어진 요청을 지워도 그 활동의 참가 기록은 남는다 */
export function useDeletePastRequest() {
  const refresh = useRefreshMine();
  return useMutation({
    mutationFn: (id: string) =>
      authorizedFetch<void>(`${requestsPath}/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }),
    onSuccess: refresh,
  });
}
