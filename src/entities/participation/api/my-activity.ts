'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authorizedFetch, useSession } from '@/entities/session';
import { ApiError } from '@/shared/api';
import { activitiesOf } from '../lib/personal';
import type { AnswerInput, MyActivity, MyEntry } from '../model/types';
import { myApplicationKey } from './questions';

// 내 활동과 앱 참여 신청(docs/api/participation.md "앱 참여 신청"). 로그인한 사용자마다 따로 둔다

const useUserId = () => useSession((state) => state.user?.id ?? null);
const myActivityKey = (activityId: string, userId: string | null) => [
  'my-activities',
  activityId,
  userId,
];
const myActivityPath = (activityId: string) =>
  `/v1/my-activities/${encodeURIComponent(activityId)}` as const;

/**
 * 홈의 내 활동(GET /v1/my-activities?sort=STATUS): 참여 중 → 대기 중 → 선발 중, 같은 상태 안에서는 다음 일정이 가까운 순. 개인 기록은 건너뛴다.
 * 홈은 지원 중 · 참가 중 카드를 다섯 장씩 보이므로 스무 개를 받는다(#192, iOS · Android와 같은 구성). 찜 · 끝난 활동은 홈에 두지 않는다. 홈에 올 때마다 다시 받는다
 */
export function useMyActivities() {
  const userId = useUserId();
  return useQuery({
    queryKey: ['my-activities', 'list', userId],
    queryFn: async () =>
      activitiesOf(
        (
          await authorizedFetch<{ items: MyEntry[] }>(
            '/v1/my-activities?sort=STATUS&status=PARTICIPATING,WAITING,SELECTING&size=20',
          )
        ).items,
      ),
    enabled: userId !== null,
    refetchOnMount: 'always',
  });
}

/**
 * 내 활동 화면(시안 ⑧-0 참여 이력)의 목록(GET /v1/my-activities?sort=DATE): 지원함 · 찜 · 끝남까지 담은 활동 전부를
 * `date` 오름차순으로(과거가 위, 미래가 아래) 백 개까지 받는다. 개인 기록(지난 활동 추가, kind PERSONAL)도 섞여 온다. 화면에 올 때마다 다시 받는다
 */
export function useMyActivityHistory() {
  const userId = useUserId();
  return useQuery({
    queryKey: ['my-activities', 'history', userId],
    queryFn: async () =>
      (
        await authorizedFetch<{ items: MyEntry[]; totalCount: number }>(
          '/v1/my-activities?sort=DATE&size=100',
        )
      ).items,
    enabled: userId !== null,
    refetchOnMount: 'always',
  });
}

/**
 * 확정된 참가자인 내 활동 전부(GET /v1/my-activities?status=PARTICIPATING,WAITING): 내 시간표 · 홈의 오늘이
 * 취소한 회차 · 고친 회차 · 쉬는 날을 맞춰 보는 데 쓴다(해석한 일정 resolved.schedules에 회차 예외가 실린다)
 */
export function useConfirmedActivities({ enabled = true } = {}) {
  const userId = useUserId();
  return useQuery({
    queryKey: ['my-activities', 'confirmed', userId],
    queryFn: async () =>
      activitiesOf(
        (
          await authorizedFetch<{ items: MyEntry[] }>(
            '/v1/my-activities?status=PARTICIPATING,WAITING&size=100',
          )
        ).items,
      ),
    enabled: enabled && userId !== null,
  });
}

/**
 * 그 활동에 대한 내 기록(GET /v1/my-activities/{id}). 담지 않았으면(404 MY_ACTIVITY_NOT_FOUND) 오류가 아니라 null이다.
 * 로그인했을 때만(그리고 enabled일 때만) 부른다
 */
export function useMyActivity(activityId: string, { enabled = true } = {}) {
  const userId = useUserId();
  return useQuery({
    queryKey: myActivityKey(activityId, userId),
    queryFn: async () => {
      try {
        return await authorizedFetch<MyActivity>(myActivityPath(activityId));
      } catch (error) {
        if (error instanceof ApiError && error.code === 'MY_ACTIVITY_NOT_FOUND')
          return null;
        throw error;
      }
    },
    enabled: enabled && userId !== null,
  });
}

/**
 * 앱 참여 신청(POST /v1/activities/{id}/applications). 바로 참여는 정원 안이면 바로 승인, 개설자 승인은 대기다.
 * answers는 지원서 질문의 답이다: 빼면 저장된 답 그대로(질문이 없는 활동 · 거절 뒤 다시 · 트랙만 바꾸기), 대기 중인 신청에 보내면 답을 통째로 바꾼다.
 * trackIds는 고른 구분 항목(묶음마다 하나): 지원할 때 고른 트랙이고, 대기 · 승인된 신청에 다시 보내면 구분만 바꾼다. 정원이 찬 트랙이면 409 TRACK_FULL(detail 끝에 그 트랙 id).
 * 응답이 내 활동이라 그대로 캐시에 넣고 홈의 내 활동 목록과 내 신청(답)은 다시 받는다
 */
export function useApply(activityId: string) {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      answers,
      trackIds,
    }: {
      answers?: AnswerInput[];
      trackIds?: string[];
    }) =>
      authorizedFetch<MyActivity>(
        `/v1/activities/${encodeURIComponent(activityId)}/applications`,
        {
          method: 'POST',
          body:
            answers || trackIds
              ? {
                  ...(trackIds && { trackIds }),
                  ...(answers && { answers }),
                }
              : undefined,
        },
      ),
    onSuccess: (mine) => {
      queryClient.setQueryData(myActivityKey(activityId, userId), mine);
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ['my-activities', 'list'] }),
        queryClient.invalidateQueries({
          queryKey: ['my-activities', 'history'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['my-activities', 'profile'],
        }),
        queryClient.invalidateQueries({
          queryKey: myApplicationKey(activityId, userId),
        }),
      ]);
    },
  });
}

/** 신청 취소 · 내 활동에서 빼기(DELETE /v1/my-activities/{id}, 기록을 지운다). 담지 않았어도 204 */
export function useCancelMyActivity(activityId: string) {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      authorizedFetch<void>(myActivityPath(activityId), { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.setQueryData(myActivityKey(activityId, userId), null);
      // 취소하면 답도 함께 지워진다
      queryClient.setQueryData(myApplicationKey(activityId, userId), null);
      // 찜을 뺐을 수 있어 찜한 활동 목록과 받아 둔 대기열의 찜 표시도 다시 받는다
      void queryClient.invalidateQueries({ queryKey: ['bookmarks'] });
      return queryClient.invalidateQueries({
        queryKey: ['my-activities', 'list'],
      });
    },
  });
}

/** 단계 기록 · 수료 기록이 바뀐 뒤: 내 활동을 응답으로 바꾸고 홈 목록과 그 활동의 타임라인(진행 상태)을 다시 받는다 */
function useAfterRecord(activityId: string) {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return (mine: MyActivity) => {
    queryClient.setQueryData(myActivityKey(activityId, userId), mine);
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: ['my-activities', 'list'] }),
      queryClient.invalidateQueries({
        queryKey: ['activity', activityId, 'timeline'],
      }),
    ]);
  };
}

/**
 * 선발 단계 결과를 본인이 남기기 · 지우기(PUT · DELETE /v1/stage-records/{scheduleId}). 바깥 신청 활동을 지원함으로 담았을 때만이다
 * (찜이면 409 NOT_APPLIED, 앱 참여 활동은 409 APP_JOIN_ACTIVITY). optionId가 null이면 지워 "아직 몰라요"로 되돌린다
 */
export function useRecordStage(activityId: string) {
  const after = useAfterRecord(activityId);
  return useMutation({
    mutationFn: ({
      scheduleId,
      optionId,
    }: {
      scheduleId: string;
      optionId: string | null;
    }) =>
      authorizedFetch<MyActivity>(
        `/v1/stage-records/${encodeURIComponent(scheduleId)}`,
        optionId
          ? { method: 'PUT', body: { statusOptionId: optionId } }
          : { method: 'DELETE' },
      ),
    onSuccess: after,
  });
}

/** 수료를 본인이 기록하기 · 지우기(PUT · DELETE /v1/my-activities/{id}/completion). 바깥 신청 활동의 참가자만(409 NOT_PARTICIPANT) */
export function useRecordCompletion(activityId: string) {
  const after = useAfterRecord(activityId);
  return useMutation({
    mutationFn: (done: boolean) =>
      authorizedFetch<MyActivity>(`${myActivityPath(activityId)}/completion`, {
        method: done ? 'PUT' : 'DELETE',
      }),
    onSuccess: after,
  });
}

/**
 * 내 활동에 담기 · 담은 방식 바꾸기(PUT /v1/my-activities/{id} {saveType, trackIds}, 통째로 바꾸기라 고른 구분을 함께 보낸다).
 * 앱 참여 활동을 신청 없이 지원함으로 담으면 409 USE_APPLICATION, 신청한 기록의 담은 방식을 바꾸면 409 APPLICATION_EXISTS
 */
export function useSaveMyActivity(activityId: string) {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      saveType,
      trackIds,
    }: {
      saveType: 'APPLIED' | 'BOOKMARKED';
      trackIds: string[];
    }) =>
      authorizedFetch<MyActivity>(myActivityPath(activityId), {
        method: 'PUT',
        body: { saveType, trackIds },
      }),
    onSuccess: (mine) => {
      queryClient.setQueryData(myActivityKey(activityId, userId), mine);
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ['my-activities', 'list'] }),
        // 활동 상세의 찜과 대기열 · 찜한 활동의 찜은 같은 찜이다
        queryClient.invalidateQueries({ queryKey: ['bookmarks'] }),
        queryClient.invalidateQueries({ queryKey: ['discover', 'queue'] }),
        queryClient.invalidateQueries({
          queryKey: ['activity', activityId, 'timeline'],
        }),
      ]);
    },
  });
}

/** 내 프로필의 활동 섹션(GET /v1/profiles/me/activities): 참여 중(참여 중 · 대기 중)과 지난 활동. 참가자인 활동에 개인 기록과 호스트의 확인을 기다리는 참여 확인 요청이 섞인다 */
export function useProfileActivities() {
  const userId = useUserId();
  return useQuery({
    queryKey: ['my-activities', 'profile', userId],
    queryFn: () =>
      authorizedFetch<{ participating: MyEntry[]; past: MyEntry[] }>(
        '/v1/profiles/me/activities',
      ),
    enabled: userId !== null,
  });
}
