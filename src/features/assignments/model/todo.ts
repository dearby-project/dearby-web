'use client';

import { nowMinute } from '@/entities/activity';
import {
  todoOf,
  useAssignments,
  useAssignmentsOf,
  useChapters,
  useChaptersOf,
} from '@/entities/assignment';
import { useNow } from '@/shared/lib';

/**
 * 한 활동의 지금 할 일(홈의 참가 중 카드): 활동 상세의 "지금 할 일"과 같은 계산이다(todoOf).
 * 이벤트이거나 과제를 보지 못하는 활동이면 null이고 받는 동안은 pending이다
 */
export function useAssignmentTodo(activityId: string, enabled: boolean) {
  const nowMin = nowMinute(useNow(60_000));
  const chapters = useChapters(activityId, { enabled });
  const list = useAssignments(activityId, { enabled });
  const items = list.data && !list.data.host ? list.data.items : [];
  return {
    nowMin,
    pending: enabled && (chapters.isPending || list.isPending),
    todo: todoOf(items, chapters.data ?? [], nowMin),
  };
}

/**
 * 여러 활동의 지금 할 일(날짜 묶음이 줄마다의 마감을 미리 알아야 해서 부모가 한꺼번에 본다). 행마다 받는 것과 같은 질의라 캐시를 나눈다.
 * activityIds는 과제를 보는 활동(확정 참가자가 있는 프로그램)만 넘긴다. 활동 id → 지금 할 일(없으면 null)
 */
export function useAssignmentTodos(activityIds: string[]) {
  const nowMin = nowMinute(useNow(60_000));
  const chapters = useChaptersOf(activityIds);
  const lists = useAssignmentsOf(activityIds);
  const todos = new Map<string, ReturnType<typeof todoOf>>();
  activityIds.forEach((id, index) => {
    const list = lists[index]?.data;
    const items = list && !list.host ? list.items : [];
    todos.set(id, todoOf(items, chapters[index]?.data ?? [], nowMin));
  });
  return todos;
}
