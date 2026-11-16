'use client';

import { useState } from 'react';
import { toast } from '@dearby/design-system';
import {
  joinsInApp,
  useActivityPermissions,
  type ActivityRecord,
} from '@/entities/activity';
import {
  useAssignments,
  useChapters,
  useDeleteAssignment,
  useSaveAssignment,
  useSaveChapters,
  type Assignment,
  type Chapter,
  type ChapterInput,
} from '@/entities/assignment';
import { ApiError, errorMessage } from '@/shared/api';
import { emptyForm, formOf, inputOf, type AssignmentForm } from '../lib/form';

/** 저장 실패 문장 */
function saveMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.code === 'NOT_PROGRAM') return '이벤트에는 챕터와 과제가 없어요';
    if (error.code === 'NOT_APP_JOIN')
      return '앱에서 신청받는 활동에만 과제를 둘 수 있어요';
    if (error.status === 403) return '고칠 수 있는 사람만 바꿀 수 있어요';
    if (error.status === 400 && error.detail?.includes('trackIds'))
      return '골라 담는 구분의 트랙은 대상으로 고를 수 없어요';
  }
  return errorMessage(error, '저장하지 못했어요. 다시 시도해 주세요');
}

const inputsOf = (chapters: Chapter[]): ChapterInput[] =>
  chapters.map(({ id, name, scheduleIds }) => ({ id, name, scheduleIds }));

/**
 * 호스트의 챕터와 과제(계약 02 "챕터와 과제", 서버 assignment.md): 챕터 이름 · 일정 묶기 · 순서(PUT …/chapters 통째로, 시트의 "저장" · 순서 바꾸기마다 바로),
 * 과제 만들기 · 고치기 · 지우기(assignment.manage)와 제출 현황. 과제는 앱에서 신청받는 활동에만 있다
 */
export function useManageAssignments(activity: ActivityRecord) {
  const permissions =
    useActivityPermissions(activity.id).data?.permissions ?? [];
  const chapters = useChapters(activity.id);
  const appJoin = joinsInApp(activity);
  const list = useAssignments(activity.id, { enabled: appJoin });
  const saveChapters = useSaveChapters(activity.id);
  const save = useSaveAssignment(activity.id);
  const remove = useDeleteAssignment(activity.id);
  const [chapterEditing, setChapterEditing] = useState<{
    chapter: Chapter | null;
  } | null>(null);
  const [formEditing, setFormEditing] = useState<{
    id?: string;
    form: AssignmentForm;
  } | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const current = chapters.data ?? [];
  const assignments = list.data?.host ? list.data.items : [];
  const putChapters = (next: ChapterInput[], done?: () => void) =>
    saveChapters.mutate(next, {
      onSuccess: () => done?.(),
      onError: (error) => toast(saveMessage(error)),
    });

  return {
    loading: chapters.isPending,
    failed: chapters.isError && !chapters.data,
    retry: () => void chapters.refetch(),
    canChapters:
      permissions.includes('activity.edit') &&
      activity.program.mode !== 'EVENT',
    canAssignments: appJoin && permissions.includes('assignment.manage'),
    appJoin,
    chapters: current,
    assignments,
    assignmentsLoading: appJoin && list.isPending,

    // 챕터
    chapterEditing,
    addChapter: () => setChapterEditing({ chapter: null }),
    editChapter: (chapter: Chapter) => setChapterEditing({ chapter }),
    closeChapter: () => setChapterEditing(null),
    savingChapters: saveChapters.isPending,
    saveChapter: (name: string, scheduleIds: string[]) => {
      const editing = chapterEditing?.chapter;
      // 일정은 챕터 하나에만: 이 챕터로 옮긴 일정은 다른 챕터에서 뺀다
      const others = inputsOf(current).map((chapter) =>
        chapter.id === editing?.id
          ? chapter
          : {
              ...chapter,
              scheduleIds: chapter.scheduleIds.filter(
                (id) => !scheduleIds.includes(id),
              ),
            },
      );
      const next = editing
        ? others.map((chapter) =>
            chapter.id === editing.id
              ? { ...chapter, name, scheduleIds }
              : chapter,
          )
        : [...others, { name, scheduleIds }];
      putChapters(next, () => {
        setChapterEditing(null);
        toast('챕터를 저장했어요');
      });
    },
    removeChapter: (id: string) =>
      putChapters(
        inputsOf(current).filter((chapter) => chapter.id !== id),
        () => {
          setChapterEditing(null);
          toast('챕터를 지웠어요. 일정과 과제는 남아요');
        },
      ),
    moveChapter: (id: string, by: -1 | 1) => {
      const next = inputsOf(current);
      const from = next.findIndex((chapter) => chapter.id === id);
      const to = from + by;
      if (from < 0 || to < 0 || to >= next.length) return;
      [next[from], next[to]] = [next[to], next[from]];
      putChapters(next);
    },

    // 과제
    formEditing,
    addAssignment: (chapterId = '') => {
      save.reset();
      setFormEditing({ form: emptyForm(chapterId) });
    },
    editAssignment: (assignment: Assignment) => {
      save.reset();
      setViewingId(null);
      setFormEditing({ id: assignment.id, form: formOf(assignment) });
    },
    closeForm: () => {
      save.reset();
      setFormEditing(null);
    },
    saving: save.isPending,
    saveError: save.error ? saveMessage(save.error) : undefined,
    saveAssignment: (form: AssignmentForm) =>
      save.mutate(
        { id: formEditing?.id, input: inputOf(form) },
        {
          onSuccess: () => {
            toast(
              formEditing?.id
                ? '과제를 고쳤어요'
                : '과제를 냈어요. 대상에게 알렸어요',
            );
            setFormEditing(null);
          },
        },
      ),
    viewing: assignments.find((assignment) => assignment.id === viewingId),
    view: (assignment: Assignment) => setViewingId(assignment.id),
    closeView: () => setViewingId(null),
    deleting: assignments.find((assignment) => assignment.id === deletingId),
    askDelete: (assignment: Assignment) => {
      remove.reset();
      setDeletingId(assignment.id);
    },
    setDeleting: (open: boolean) => !open && setDeletingId(null),
    removing: remove.isPending,
    removeError: remove.error
      ? errorMessage(remove.error, '지우지 못했어요. 다시 시도해 주세요')
      : undefined,
    confirmDelete: () =>
      deletingId &&
      remove.mutate(deletingId, {
        onSuccess: () => {
          setDeletingId(null);
          setViewingId(null);
          toast('과제를 지웠어요');
        },
      }),
  };
}

export type ManageAssignments = ReturnType<typeof useManageAssignments>;
