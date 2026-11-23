import { dueDday, type todoOf } from '@/entities/assignment';
import {
  isPersonal,
  nextOf,
  type MyActivity,
  type MyEntry,
} from '@/entities/participation';

type Todo = ReturnType<typeof todoOf>;

/** 줄이 과제를 보는 활동인지(행이 지금 할 일을 받는 조건과 같다): 확정 참가 중인 이벤트 아닌 프로그램 */
export const watchesTodo = (mine: MyActivity) =>
  mine.status === 'PARTICIPATING' && mine.activity.program.mode !== 'EVENT';

/**
 * 줄의 다음 날짜(서울 날짜 `yyyy-MM-dd`): 줄 오른쪽 "D-n · 무엇"과 같은 날이다. MyActivityRow가 같은 순서로 고른다 —
 * 아직 안 지난 과제 마감(있으면), 아니면 다음 일정 · 발표 · 마감(nextOf). 둘 다 없으면 null
 */
export function rowDay(mine: MyEntry, todo: Todo | undefined, nowMin: number) {
  if (isPersonal(mine)) return null;
  if (todo && dueDday(todo.first, nowMin)) return todo.first.dueAt.date;
  if (nextOf(mine, nowMin) && mine.next) return mine.next.at.date;
  return null;
}

/** 줄을 날짜로 묶는다: 가까운 날짜부터, 날짜 없는 줄은 맨 아래(day가 null). 같은 날 안은 받은 순서 그대로 */
export function groupByRowDay<T extends MyEntry>(
  items: T[],
  dayOf: (item: T) => string | null,
) {
  const byDay = new Map<string | null, T[]>();
  for (const item of items) {
    const day = dayOf(item);
    const group = byDay.get(day);
    if (group) group.push(item);
    else byDay.set(day, [item]);
  }
  return [...byDay]
    .sort(([a], [b]) =>
      a === b ? 0 : a === null ? 1 : b === null ? -1 : a < b ? -1 : 1,
    )
    .map(([day, rows]) => ({ day, items: rows }));
}
