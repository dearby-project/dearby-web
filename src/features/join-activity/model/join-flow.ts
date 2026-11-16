'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  joinsInApp,
  useActivityPermissions,
  type ActivityRecord,
} from '@/entities/activity';
import {
  answerProblem,
  answersBody,
  emptyAnswer,
  questionIdOf,
  useActivityQuestions,
  useApply,
  useCancelMyActivity,
  useMyActivity,
  useMyApplication,
  type AnswerValue,
} from '@/entities/participation';
import { isProfileMissing, useMyProfile } from '@/entities/profile';
import { useSession } from '@/entities/session';
import { openLogin } from '@/features/auth';
import { openCreateProfile } from '@/features/create-profile';
import { ApiError, errorMessage } from '@/shared/api';
import { toast } from '@dearby/design-system';

/**
 * 막대에 그릴 것(서버 docs/api/participation.md "앱 참여 신청"):
 * join(참여 · 신청) · closed(모집 예정 · 마감, 누를 수 없음) · pending · approved · rejected(다시 신청할 수 있으면 retry) · none(그리지 않음)
 */
export type JoinView =
  | { type: 'none' }
  | { type: 'join'; label: string }
  | { type: 'closed'; label: string }
  | { type: 'pending' }
  | { type: 'approved' }
  | { type: 'rejected'; retry: boolean };

/** 신청 실패 문장. 서버가 준 문장(detail)이 있으면 그것. 칸 하나의 문제(필수 답 · 형식)는 칸 옆에 따로 보인다 */
function applyMessage(error: unknown) {
  if (error instanceof ApiError)
    switch (error.code) {
      case 'ANSWER_REQUIRED':
        return '꼭 답해야 하는 질문이 있어요';
      case 'APPLICATION_DECIDED':
        return '개설자가 결정한 신청은 답을 고칠 수 없어요';
      case 'FULL':
        return '정원이 찼어요';
      case 'RECRUITMENT_NOT_OPEN':
        return '모집 중이 아니에요';
      case 'APPLICATION_REJECTED':
        return '이 활동에는 다시 참여할 수 없어요';
    }
  return errorMessage(error, '참여하지 못했어요. 다시 시도해 주세요');
}

/**
 * 앱 참여 활동(바로 참여 · 개설자 승인)의 참여 흐름(시안 ㉙-d · ㉙-e). 내 기록(GET /v1/my-activities/{id})과 내 권한으로 막대를 정한다:
 * 개설자(activity.edit)에게는 막대를 그리지 않는다(화면 머리 ⋯가 개설자 도구다). 로그인하지 않았으면 참여하기가 로그인 시트를 연다.
 * 참여 · 신청은 확인 시트에서 한 번 더 누른다. 지원서 질문이 있으면 그 시트가 지원서다(칸마다 답, 필수 미답 · 형식은 칸 옆에, 서버 400 ANSWER_REQUIRED도 그 칸에).
 * 신청한 뒤에는 막대의 "지원서"로 낸 답을 보고, 대기 중이고 모집 중이면 답을 고친다(같은 신청 요청에 answers, 상태는 그대로). 프로필이 없으면 시트 대신 프로필 만들기를 연다(개설자에게 이름 · 핸들 · 사진이 가서).
 * 취소는 기록을 지우는 것이라 확인 대화상자로 한 번 묻는다. 모집 상태가 그 사이 바뀌어 거절되면(409 RECRUITMENT_NOT_OPEN) 활동을 다시 받는다
 */
export function useJoinFlow(activity: ActivityRecord | undefined) {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const status = useSession((state) => state.status);
  const id = activity?.id ?? '';
  // 받는 중이거나 바깥 링크 활동이면 내 기록을 묻지 않는다(막대도 없다)
  const inApp = activity !== undefined && joinsInApp(activity);
  const mine = useMyActivity(id, { enabled: inApp });
  const permissions = useActivityPermissions(id);
  const profile = useMyProfile({ enabled: inApp && status === 'signedIn' });
  const apply = useApply(id);
  const cancel = useCancelMyActivity(id);
  const questionSet = useActivityQuestions(id, { enabled: inApp });
  const questions = questionSet.data?.questions ?? [];
  const [confirming, setConfirming] = useState(false);
  const [canceling, setCanceling] = useState(false);
  // 신청 시트를 지원서 고치기로 열었는지(대기 중인 신청의 답 바꾸기)
  const [revising, setRevising] = useState(false);
  const [viewing, setViewing] = useState(false);
  const [values, setValues] = useState<Record<string, AnswerValue>>({});
  const [tried, setTried] = useState(false);

  const instant = activity?.joinMode === 'INSTANT';
  const open = activity?.recruitmentStatus === 'OPEN';
  const host = permissions.data?.permissions.includes('activity.edit');
  const approval = mine.data?.approvalStatus ?? null;
  // 내 신청과 답: 신청한 뒤에만 묻는다
  const application = useMyApplication(id, { enabled: approval !== null });
  const answers = application.data?.answers ?? [];

  const view: JoinView =
    !inApp ||
    status === 'loading' ||
    (status === 'signedIn' && (mine.isPending || permissions.isPending)) ||
    host
      ? { type: 'none' }
      : approval === 'PENDING'
        ? { type: 'pending' }
        : approval === 'APPROVED'
          ? { type: 'approved' }
          : approval === 'REJECTED'
            ? // 바로 참여는 거절을 우회하지 못한다(서버 409 APPLICATION_REJECTED)
              { type: 'rejected', retry: open && !instant }
            : open
              ? { type: 'join', label: instant ? '참여하기' : '참여 신청' }
              : {
                  type: 'closed',
                  label:
                    activity?.recruitmentStatus === 'UPCOMING'
                      ? '모집 예정'
                      : '모집 마감',
                };

  /** 신청 시트를 연다. 낸 답이 있으면(거절 뒤 다시 · 답 고치기) 그것에서 시작한다 */
  const openSheet = (revise: boolean) => {
    apply.reset();
    setTried(false);
    setRevising(revise);
    setValues(
      Object.fromEntries(
        questions.map((question) => [
          question.id,
          emptyAnswer(
            question,
            answers.find((answer) => answer.questionId === question.id),
          ),
        ]),
      ),
    );
    setConfirming(true);
  };

  const start = () => {
    if (status !== 'signedIn') return openLogin(pathname);
    // 프로필이 있는지 모르는 동안은 기다린다(없이 신청하면 개설자에게 이름이 비어 간다).
    // 질문을 모르는 동안도 기다린다(질문 없이 열면 필수 답이 빠져 400)
    if (profile.isPending || questionSet.isPending) return;
    if (isProfileMissing(profile.error)) return openCreateProfile();
    openSheet(false);
  };

  // 칸마다 문제: 보내 보기 전에는 보이지 않고, 서버가 칸 하나를 짚으면(필수 답 · 형식) 그 칸에 붙인다
  const serverField =
    apply.error instanceof ApiError &&
    (apply.error.code === 'ANSWER_REQUIRED' || apply.error.status === 400)
      ? questionIdOf(apply.error.detail)
      : undefined;
  const fieldError = (questionId: string) => {
    const question = questions.find((item) => item.id === questionId);
    if (!question) return undefined;
    const local = tried
      ? answerProblem(question, values[questionId] ?? null)
      : undefined;
    // 링크의 https 안내는 디자인 시스템 답 칸이 칸을 떠날 때 스스로 보인다(두 번 보이지 않게)
    if (local && !(question.kind === 'LINK' && local.startsWith('https')))
      return local;
    if (serverField === questionId)
      return apply.error instanceof ApiError &&
        apply.error.code === 'ANSWER_REQUIRED'
        ? '꼭 답해 주세요'
        : '답의 형식이 맞지 않아요';
    return undefined;
  };
  const fieldInvalid = questions.some((question) =>
    answerProblem(question, values[question.id] ?? null),
  );

  return {
    view,
    /** 개설자가 수료로 표시했는지(참여 확정 대신 "수료했어요") */
    completed: mine.data?.completion != null,
    instant,
    start,
    confirming,
    setConfirming,
    questions,
    revising,
    values,
    setValue: (questionId: string, value: AnswerValue) =>
      setValues((current) => ({ ...current, [questionId]: value })),
    fieldError,
    applying: apply.isPending,
    // 칸에 붙인 오류는 아래 줄에 되풀이하지 않는다
    applyError:
      apply.error && !serverField ? applyMessage(apply.error) : undefined,
    /** 내 지원서(낸 답) 시트. 질문이 없는 활동이면 답도 없어 열 곳이 없다 */
    answers,
    hasApplication: answers.length > 0 || questions.length > 0,
    viewing,
    setViewing,
    // 대기 중이고 모집 중이면 답을 바꿀 수 있다(승인 뒤 409 APPLICATION_DECIDED, 모집 끝 409 RECRUITMENT_NOT_OPEN)
    canRevise: approval === 'PENDING' && open && questions.length > 0,
    revise: () => {
      setViewing(false);
      openSheet(true);
    },
    confirm: () => {
      setTried(true);
      if (fieldInvalid) return;
      apply.mutate(
        questions.length > 0 ? answersBody(questions, values) : undefined,
        {
          onSuccess: () => {
            setConfirming(false);
            if (revising) toast('지원서를 고쳤어요');
          },
          onError: (error) => {
            if (
              error instanceof ApiError &&
              error.code === 'RECRUITMENT_NOT_OPEN'
            )
              void queryClient.invalidateQueries({
                queryKey: ['activity', id],
              });
          },
        },
      );
    },
    canceling,
    openCancel: () => {
      cancel.reset();
      setCanceling(true);
    },
    setCanceling,
    removing: cancel.isPending,
    cancelError: cancel.error
      ? errorMessage(cancel.error, '취소하지 못했어요. 다시 시도해 주세요')
      : undefined,
    confirmCancel: () =>
      cancel.mutate(undefined, { onSuccess: () => setCanceling(false) }),
  };
}

export type JoinFlow = ReturnType<typeof useJoinFlow>;
