'use client';

import { useState } from 'react';
import { toast } from '@dearby/design-system';
import { nowMinute, type ActivityRecord } from '@/entities/activity';
import {
  canSubmit,
  currentChapterId,
  dueMinute,
  isDone,
  useAssignments,
  useChapters,
  useSubmitAssignment,
  type Assignment,
} from '@/entities/assignment';
import { ApiError, errorMessage } from '@/shared/api';
import { useNow } from '@/shared/lib';

/** 제출 실패 문장 */
function submitMessage(error: unknown) {
  if (error instanceof ApiError)
    switch (error.code) {
      case 'ASSIGNMENT_CLOSED':
        return '마감이 지나 낼 수 없어요';
      case 'ASSIGNMENT_NOT_OPEN':
        return '아직 낼 수 있는 때가 아니에요';
      case 'NOT_PARTICIPANT':
        return '참여가 확정된 사람만 낼 수 있어요';
      case 'ASSIGNMENT_NOT_FOUND':
        return '과제를 찾지 못했어요. 지워졌을 수 있어요';
    }
  return errorMessage(error, '내지 못했어요. 다시 시도해 주세요');
}

/** 과제를 여는 주소(알림 · 지금 할 일이 쓴다) */
export const assignmentHref = (activityId: string, assignmentId: string) =>
  `/activities/${activityId}?assignment=${encodeURIComponent(assignmentId)}`;

/**
 * 활동 상세의 챕터와 과제(계약 02 "챕터와 과제" · "활동의 시간표"의 목록 규칙, 서버 assignment.md):
 * 챕터는 누구나, 과제는 확정된 참가자(내가 대상인 것과 내 상태) · 호스트만 본다. 챕터마다 접고 펼치고 처음에는 지금의 챕터만 펼친다.
 * 과제를 누르면 과제 시트(주소의 ?assignment=로도 연다: 알림 ASSIGNMENT_POSTED · ASSIGNMENT_DUE)
 */
export function useCurriculum(
  activity: ActivityRecord,
  /** 연 과제를 주소(?assignment=)에 두는 화면이 넘긴다. 없으면 이 안에서 쥔다(홈의 상세 칸) */
  route?: { openId: string | null; setOpenId: (id: string | null) => void },
) {
  const nowMin = nowMinute(useNow(60_000));
  const program = activity.program.mode !== 'EVENT';
  const chapters = useChapters(activity.id, { enabled: program });
  const list = useAssignments(activity.id, { enabled: program });
  const submit = useSubmitAssignment(activity.id);
  const [toggled, setToggled] = useState<Record<string, boolean>>({});

  const assignments = list.data && !list.data.host ? list.data.items : [];
  const current = currentChapterId(chapters.data ?? [], nowMin);
  const [localId, setLocalId] = useState<string | null>(null);
  const openId = route ? route.openId : localId;
  const opened = assignments.find((item) => item.id === openId);

  // 지금 할 일: 아직 낼 수 있는 가장 가까운 마감의 덩어리(같은 마감) · 그 가운데 낸 수
  const upcoming = assignments
    .filter((item) => !isDone(item) && canSubmit(item, nowMin))
    .sort((a, b) => dueMinute(a) - dueMinute(b));
  const next = upcoming[0];
  const sameDue = next
    ? assignments.filter((item) => dueMinute(item) === dueMinute(next))
    : [];

  const setOpen = route ? route.setOpenId : setLocalId;

  return {
    nowMin,
    chapters: chapters.data ?? [],
    assignments,
    /** 과제를 보는 확정된 참가자인지 */
    participant: list.data?.host === false,
    loading: chapters.isPending,
    isExpanded: (chapterId: string) =>
      toggled[chapterId] ?? chapterId === current,
    toggle: (chapterId: string) =>
      setToggled((state) => ({
        ...state,
        [chapterId]: !(state[chapterId] ?? chapterId === current),
      })),
    todo: next
      ? {
          first: next,
          count: sameDue.length,
          done: sameDue.filter(isDone).length,
          chapter: chapters.data?.find(
            (chapter) => chapter.id === next.chapterId,
          )?.name,
        }
      : null,
    opened,
    open: (assignment: Assignment) => {
      submit.reset();
      setOpen(assignment.id);
    },
    close: () => setOpen(null),
    submitting: submit.isPending,
    submitError: submit.error ? submitMessage(submit.error) : undefined,
    submit: (
      assignment: Assignment,
      body: { links: string[]; memo: string | null } | null,
    ) =>
      submit.mutate(
        { assignmentId: assignment.id, body },
        {
          onSuccess: (result) =>
            toast(
              body === null
                ? '낸 것을 거뒀어요'
                : result.status === 'LATE'
                  ? '늦게 냈어요'
                  : '과제를 냈어요',
            ),
        },
      ),
  };
}

export type Curriculum = ReturnType<typeof useCurriculum>;
