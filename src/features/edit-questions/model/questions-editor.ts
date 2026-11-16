'use client';

import { useState } from 'react';
import { toast } from '@dearby/design-system';
import {
  useActivityQuestions,
  useSaveQuestions,
} from '@/entities/participation';
import { ApiError, errorMessage } from '@/shared/api';
import {
  draftOf,
  inputOf,
  MAX_QUESTIONS,
  newDraft,
  sameQuestions,
  type QuestionDraft,
} from '../lib/draft';

/** 저장 실패 문장 */
function saveMessage(error: unknown) {
  if (error instanceof ApiError)
    switch (error.code) {
      case 'QUESTIONS_LOCKED':
        return '신청을 받은 뒤에는 질문을 더하거나 순서만 바꿀 수 있어요';
      case 'NOT_APP_JOIN':
        return '앱에서 신청받는 활동에만 질문을 둘 수 있어요';
    }
  if (error instanceof ApiError && error.status === 403)
    return '활동을 고칠 수 있는 사람만 바꿀 수 있어요';
  return errorMessage(error, '저장하지 못했어요. 다시 시도해 주세요');
}

/**
 * 지원서 질문 편집(호스트, PUT /v1/activities/{id}/questions 통째로 바꾸기). 받은 질문에서 시작해 화면 안에서 고치고,
 * 바꾼 게 있으면 아래 막대의 "저장"으로 한 번에 보낸다. 신청이 하나라도 있으면(locked) 받은 질문은 잠겨 고치기 · 지우기가 없고
 * 순서 바꾸기와 새 질문 더하기만 된다(서버 409 QUESTIONS_LOCKED). 잠긴 줄 그 사이에 신청이 들어와 409를 받으면 질문을 다시 받는다
 */
export function useQuestionsEditor(activityId: string) {
  const set = useActivityQuestions(activityId);
  const save = useSaveQuestions(activityId);
  const saved = (set.data?.questions ?? []).map(draftOf);
  const locked = set.data?.locked ?? false;
  // 고치기 전에는 null(받은 질문 그대로)
  const [draft, setDraft] = useState<QuestionDraft[] | null>(null);
  const [editing, setEditing] = useState<{
    value: QuestionDraft;
    isNew: boolean;
  } | null>(null);
  const questions = draft ?? saved;
  const changed = draft !== null && !sameQuestions(draft, saved);
  const lockedIds = new Set(
    locked ? saved.map((question) => question.key) : [],
  );

  const update = (next: QuestionDraft[]) => {
    save.reset();
    setDraft(next);
  };
  const move = (key: string, by: -1 | 1) => {
    const from = questions.findIndex((question) => question.key === key);
    const to = from + by;
    if (from < 0 || to < 0 || to >= questions.length) return;
    const next = [...questions];
    [next[from], next[to]] = [next[to], next[from]];
    update(next);
  };

  return {
    loading: set.isPending,
    failed: set.isError && !set.data,
    forbidden: set.error instanceof ApiError && set.error.status === 403,
    retry: () => void set.refetch(),
    locked,
    questions,
    isLocked: (key: string) => lockedIds.has(key),
    canAdd: questions.length < MAX_QUESTIONS,
    changed,
    move,
    editing,
    add: () => setEditing({ value: newDraft(), isNew: true }),
    edit: (question: QuestionDraft) =>
      setEditing({ value: question, isNew: false }),
    close: () => setEditing(null),
    apply: (value: QuestionDraft) => {
      const exists = questions.some((question) => question.key === value.key);
      update(
        exists
          ? questions.map((question) =>
              question.key === value.key ? value : question,
            )
          : [...questions, value],
      );
      setEditing(null);
    },
    remove: (key: string) => {
      update(questions.filter((question) => question.key !== key));
      setEditing(null);
    },
    revert: () => {
      save.reset();
      setDraft(null);
    },
    saving: save.isPending,
    saveError: save.error ? saveMessage(save.error) : undefined,
    submit: () =>
      save.mutate(questions.map(inputOf), {
        onSuccess: () => {
          setDraft(null);
          toast('지원서를 저장했어요');
        },
        onError: (error) => {
          if (error instanceof ApiError && error.code === 'QUESTIONS_LOCKED')
            void set.refetch();
        },
      }),
  };
}

export type QuestionsEditor = ReturnType<typeof useQuestionsEditor>;
