'use client';

import { Fragment, type ReactNode } from 'react';
import { RowList } from '@dearby/design-system';
import { DayTitleHeader } from '@/entities/activity';
import { isPersonal, type MyEntry } from '@/entities/participation';
import { useAssignmentTodos } from '@/features/assignments';
import { groupByRowDay, rowDay, watchesTodo } from '../lib/day';

/**
 * 내 활동 줄의 날짜 묶음(계약 02 "내 활동 줄의 날짜 묶음"): 줄마다의 다음 날짜(줄 오른쪽 "D-n · 무엇"과 같은 날)로 묶고 날짜마다 소제목을 둔다.
 * 가까운 날짜부터, 다음 날짜가 없는 줄(개인 기록 포함)은 맨 아래 "날짜 없음". 행 하나는 renderRow가 그린다
 */
export function MyActivityDaySections<T extends MyEntry>({
  items,
  nowMin,
  renderRow,
}: {
  items: T[];
  nowMin: number;
  renderRow: (item: T) => ReactNode;
}) {
  // 과제 마감이 줄의 날짜일 수 있어 행과 같은 질의(캐시를 나눈다)로 미리 본다
  const todos = useAssignmentTodos(
    items.flatMap((item) =>
      !isPersonal(item) && watchesTodo(item) ? [item.activityId] : [],
    ),
  );
  const groups = groupByRowDay(items, (item) =>
    rowDay(
      item,
      isPersonal(item) ? undefined : todos.get(item.activityId),
      nowMin,
    ),
  );
  return (
    <>
      {groups.map((group) => (
        <Fragment key={group.day ?? 'none'}>
          <DayTitleHeader day={group.day} nowMin={nowMin} />
          <RowList>{group.items.map(renderRow)}</RowList>
        </Fragment>
      ))}
    </>
  );
}
