import { ddayAt, minuteAt, type Moment } from '@/entities/activity';
import type { Assignment, Chapter, SubmissionStatus } from '../model/types';

// 과제 · 챕터의 순수 함수(계약 02 "챕터와 과제")

/** 상태 이름 */
export const STATUS_TEXT: Record<SubmissionStatus, string> = {
  NOT_SUBMITTED: '아직 안 냄',
  SUBMITTED: '냈어요',
  LATE: '늦게 냈어요',
  MISSED: '내지 않았어요',
};

/** 마감 분(시각을 모르면 그날 23:59) */
export const dueMinute = (assignment: Assignment) =>
  minuteAt(assignment.dueAt, 'end');

/** 낼 수 있기 시작하는 분(없으면 아주 이른 때, 시각을 모르면 00:00) */
export const openMinute = (assignment: Assignment) =>
  assignment.opensAt ? minuteAt(assignment.opensAt, 'start') : -Infinity;

/** 지금 낼(다시 낼 · 거둘) 수 있는지: 열렸고 마감 전이거나 늦은 제출을 받는다 */
export const canSubmit = (assignment: Assignment, nowMin: number) =>
  nowMin >= openMinute(assignment) &&
  (nowMin <= dueMinute(assignment) || assignment.acceptLate);

/** 마감까지 남은 날 글("D-4", 지났으면 빈 글) */
export const dueDday = (assignment: Assignment, nowMin: number) =>
  dueMinute(assignment) >= nowMin
    ? (ddayAt(dueMinute(assignment), nowMin) ?? '')
    : '';

/** 마감이 같은(같은 분) 과제끼리 한 덩어리(마감 순) */
export function groupByDue(assignments: Assignment[]) {
  const groups: { due: Moment; items: Assignment[] }[] = [];
  for (const assignment of [...assignments].sort(
    (a, b) => dueMinute(a) - dueMinute(b),
  )) {
    const last = groups.at(-1);
    if (last && minuteAt(last.due, 'end') === dueMinute(assignment))
      last.items.push(assignment);
    else groups.push({ due: assignment.dueAt, items: [assignment] });
  }
  return groups;
}

/** 챕터의 때: 지난 · 지금 · 앞으로. 기간을 모르면 앞으로 */
export function chapterPhase(chapter: Chapter, nowMin: number) {
  const { from, to } = chapter.period;
  if (to && minuteAt(to, 'end') < nowMin) return 'past';
  if (from && minuteAt(from, 'start') <= nowMin) return 'now';
  return 'future';
}

/**
 * 지금의 챕터(계약: 오늘이 기간 안에 있는 챕터, 없으면 다음에 시작하는 챕터). 모두 지났으면 null
 */
export function currentChapterId(chapters: Chapter[], nowMin: number) {
  return (
    chapters.find((chapter) => chapterPhase(chapter, nowMin) === 'now')?.id ??
    chapters.find((chapter) => chapterPhase(chapter, nowMin) === 'future')
      ?.id ??
    null
  );
}

/** 낸 것인지(냈어요 · 늦게 냈어요) */
export const isDone = (assignment: Assignment) =>
  assignment.status === 'SUBMITTED' || assignment.status === 'LATE';

/**
 * 지금 할 일(계약 02 "챕터와 과제"): 아직 낼 수 있는 과제 가운데 마감이 가장 가까운 것과, 그 마감이 같은 과제 덩어리의 수 · 낸 수 · 챕터 이름.
 * 낼 것이 남지 않았으면 null
 */
export function todoOf(
  assignments: Assignment[],
  chapters: Chapter[],
  nowMin: number,
) {
  const first = assignments
    .filter((item) => !isDone(item) && canSubmit(item, nowMin))
    .sort((a, b) => dueMinute(a) - dueMinute(b))[0];
  if (!first) return null;
  const sameDue = assignments.filter(
    (item) => dueMinute(item) === dueMinute(first),
  );
  return {
    first,
    count: sameDue.length,
    done: sameDue.filter(isDone).length,
    chapter: chapters.find((chapter) => chapter.id === first.chapterId)?.name,
  };
}
