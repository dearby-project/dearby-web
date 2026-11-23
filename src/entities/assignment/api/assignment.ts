'use client';

import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { authorizedFetch, useSession } from '@/entities/session';
import { ApiError } from '@/shared/api';
import type {
  Assignment,
  AssignmentInput,
  AssignmentList,
  Chapter,
  ChapterInput,
  SubmissionList,
} from '../model/types';

// 챕터와 과제(dearby-server docs/api/assignment.md). 과제 목록은 사람(호스트 · 참가자)마다 달라 키에 사용자를 둔다

const useUserId = () => useSession((state) => state.user?.id ?? null);
const activityPath = (activityId: string) =>
  `/v1/activities/${encodeURIComponent(activityId)}` as const;

/** 챕터 질의(누구나). 이벤트 · 없는 서버면 빈 목록이다 */
const chaptersQuery = (activityId: string, enabled: boolean) => ({
  queryKey: ['chapters', activityId],
  queryFn: async () => {
    try {
      return (
        await authorizedFetch<{ chapters: Chapter[] }>(
          `${activityPath(activityId)}/chapters`,
        )
      ).chapters;
    } catch (error) {
      if (
        error instanceof ApiError &&
        (error.status === 404 || error.code === 'NOT_PROGRAM')
      )
        return [];
      throw error;
    }
  },
  enabled,
});

/** 챕터(누구나). 이벤트 · 없는 서버면 빈 목록이다 */
export function useChapters(activityId: string, { enabled = true } = {}) {
  const status = useSession((state) => state.status);
  return useQuery(chaptersQuery(activityId, enabled && status !== 'loading'));
}

/** 여러 활동의 챕터를 한 번에(같은 질의라 활동마다 받은 것과 캐시를 나눈다). 결과는 활동 순서와 같다 */
export function useChaptersOf(activityIds: string[], { enabled = true } = {}) {
  const status = useSession((state) => state.status);
  return useQueries({
    queries: activityIds.map((id) =>
      chaptersQuery(id, enabled && status !== 'loading'),
    ),
  });
}

/** 챕터 통째로 바꾸기(PUT, activity.edit). 보낸 순서가 챕터 순서다 */
export function useSaveChapters(activityId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (chapters: ChapterInput[]) =>
      authorizedFetch<{ chapters: Chapter[] }>(
        `${activityPath(activityId)}/chapters`,
        { method: 'PUT', body: { chapters } },
      ),
    onSuccess: ({ chapters }) =>
      queryClient.setQueryData(['chapters', activityId], chapters),
  });
}

/** 과제 목록 질의. 사람(호스트 · 참가자)마다 달라 키에 사용자를 둔다 */
const assignmentsQuery = (
  activityId: string,
  userId: string | null,
  enabled: boolean,
) => ({
  queryKey: ['assignments', activityId, userId],
  queryFn: async () => {
    try {
      return await authorizedFetch<AssignmentList>(
        `${activityPath(activityId)}/assignments`,
      );
    } catch (error) {
      if (
        error instanceof ApiError &&
        (error.status === 404 || error.status === 409)
      )
        return null;
      throw error;
    }
  },
  enabled: enabled && userId !== null,
});

/**
 * 과제 목록. 호스트도 확정된 참가자도 아니면(409 NOT_PARTICIPANT) · 과제가 없는 활동(409 NOT_APP_JOIN · NOT_PROGRAM) · 없는 서버(404)면 null이다
 */
export function useAssignments(activityId: string, { enabled = true } = {}) {
  const userId = useUserId();
  return useQuery(assignmentsQuery(activityId, userId, enabled));
}

/** 여러 활동의 과제 목록을 한 번에(활동마다 받은 것과 캐시를 나눈다). 결과는 활동 순서와 같다 */
export function useAssignmentsOf(
  activityIds: string[],
  { enabled = true } = {},
) {
  const userId = useUserId();
  return useQueries({
    queries: activityIds.map((id) => assignmentsQuery(id, userId, enabled)),
  });
}

/** 과제가 바뀐 뒤: 과제 목록 · 챕터(과제 id와 기간) · 캘린더에 들어가는 것을 다시 받는다 */
function useAfterChange(activityId: string) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['assignments', activityId] }),
      queryClient.invalidateQueries({ queryKey: ['chapters', activityId] }),
    ]);
}

/** 과제 만들기 · 고치기(id가 있으면 PUT 통째로) */
export function useSaveAssignment(activityId: string) {
  const after = useAfterChange(activityId);
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: AssignmentInput }) =>
      id
        ? authorizedFetch<Assignment>(
            `/v1/assignments/${encodeURIComponent(id)}`,
            { method: 'PUT', body: input },
          )
        : authorizedFetch<Assignment>(
            `${activityPath(activityId)}/assignments`,
            {
              method: 'POST',
              body: input,
            },
          ),
    onSuccess: after,
  });
}

/** 과제 지우기(낸 것도 함께 지워진다) */
export function useDeleteAssignment(activityId: string) {
  const after = useAfterChange(activityId);
  return useMutation({
    mutationFn: (id: string) =>
      authorizedFetch<void>(`/v1/assignments/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }),
    onSuccess: after,
  });
}

/** 제출 현황(호스트) */
export function useSubmissions(assignmentId: string | null) {
  const userId = useUserId();
  return useQuery({
    queryKey: ['assignments', 'submissions', assignmentId, userId],
    queryFn: () =>
      authorizedFetch<SubmissionList>(
        `/v1/assignments/${encodeURIComponent(assignmentId ?? '')}/submissions`,
      ),
    enabled: assignmentId !== null && userId !== null,
  });
}

/**
 * 과제 내기 · 다시 내기(PUT) · 거두기(DELETE /v1/assignment-submissions/{assignmentId}). 응답이 그 과제(내 상태 · 낸 것)라 목록을 다시 받는다.
 * 낼 수 있기 전 409 ASSIGNMENT_NOT_OPEN, 마감 뒤(늦은 제출을 받지 않으면) 409 ASSIGNMENT_CLOSED
 */
export function useSubmitAssignment(activityId: string) {
  const after = useAfterChange(activityId);
  return useMutation({
    mutationFn: ({
      assignmentId,
      body,
    }: {
      assignmentId: string;
      body: { links: string[]; memo: string | null } | null;
    }) =>
      authorizedFetch<Assignment>(
        `/v1/assignment-submissions/${encodeURIComponent(assignmentId)}`,
        body ? { method: 'PUT', body } : { method: 'DELETE' },
      ),
    onSuccess: after,
  });
}
