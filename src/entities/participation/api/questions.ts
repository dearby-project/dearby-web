'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authorizedFetch, useSession } from '@/entities/session';
import { ApiError } from '@/shared/api';
import type {
  MyApplication,
  ParticipantDetail,
  QuestionInput,
  QuestionSet,
} from '../model/types';

// 지원서 질문과 답(docs/api/participation.md "지원서 질문과 답변"). 답은 지원자 본인과 호스트만 본다

const useUserId = () => useSession((state) => state.user?.id ?? null);
const questionsPath = (activityId: string) =>
  `/v1/activities/${encodeURIComponent(activityId)}/questions` as const;
/** 질문은 토큰 없이도 받지만, 숨긴 프로그램의 개설자처럼 토큰이 있어야 보이는 사람이 있어 키에 사용자를 둔다 */
const questionsKey = (activityId: string, userId: string | null) => [
  'questions',
  activityId,
  userId,
];
export const myApplicationKey = (activityId: string, userId: string | null) => [
  'my-applications',
  activityId,
  userId,
];

/** 활동의 지원서 질문(GET …/questions). 로그인했으면 토큰을 붙인다. 질문이 없으면 빈 목록이다 */
export function useActivityQuestions(
  activityId: string,
  { enabled = true } = {},
) {
  const userId = useUserId();
  const status = useSession((state) => state.status);
  return useQuery({
    queryKey: questionsKey(activityId, userId),
    queryFn: () => authorizedFetch<QuestionSet>(questionsPath(activityId)),
    // 로그인 상태를 되찾는 동안은 기다린다(토큰 없이 받은 답이 개설자에게 남지 않게)
    enabled: enabled && activityId !== '' && status !== 'loading',
  });
}

/**
 * 질문 바꾸기(PUT …/questions, 통째로). 신청이 있으면 지금 질문은 그대로 두고 순서 바꾸기 · 새 질문만 된다(409 QUESTIONS_LOCKED).
 * 응답이 새 지원서라 그대로 캐시에 넣는다
 */
export function useSaveQuestions(activityId: string) {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (questions: QuestionInput[]) =>
      authorizedFetch<QuestionSet>(questionsPath(activityId), {
        method: 'PUT',
        body: { questions },
      }),
    onSuccess: (set) =>
      queryClient.setQueryData(questionsKey(activityId, userId), set),
  });
}

/** 내 신청과 답(GET /v1/my-applications/{id}). 신청이 없으면(404 APPLICATION_NOT_FOUND) 오류가 아니라 null이다 */
export function useMyApplication(activityId: string, { enabled = true } = {}) {
  const userId = useUserId();
  return useQuery({
    queryKey: myApplicationKey(activityId, userId),
    queryFn: async () => {
      try {
        return await authorizedFetch<MyApplication>(
          `/v1/my-applications/${encodeURIComponent(activityId)}`,
        );
      } catch (error) {
        if (error instanceof ApiError && error.code === 'APPLICATION_NOT_FOUND')
          return null;
        throw error;
      }
    },
    enabled: enabled && userId !== null,
  });
}

/** 신청자 한 사람과 답(GET …/participants/{userId}). participant.view · participant.decide 가운데 하나가 있어야 한다 */
export function useParticipant(
  activityId: string,
  participantId: string | null,
) {
  const userId = useUserId();
  return useQuery({
    queryKey: ['participants', activityId, userId, participantId],
    queryFn: () =>
      authorizedFetch<ParticipantDetail>(
        `/v1/activities/${encodeURIComponent(activityId)}/participants/${encodeURIComponent(participantId ?? '')}`,
      ),
    enabled: userId !== null && participantId !== null,
  });
}
