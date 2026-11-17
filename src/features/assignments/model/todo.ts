'use client';

import { nowMinute } from '@/entities/activity';
import { todoOf, useAssignments, useChapters } from '@/entities/assignment';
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
