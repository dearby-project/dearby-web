import type {
  HomeActivity,
  MyActivity,
  MyActivityStatus,
} from '../model/types';
import { dayKeyOf } from './date';

const time = (iso: string) => new Date(iso).getTime();

// 홈 내 활동의 상태 순서(시안 "홈에서 바뀌는 것"): 참여 중 → 대기 중 → 선발 중
const STATUS_ORDER: MyActivityStatus[] = [
  'participating',
  'waiting',
  'selecting',
];

/** 내 활동: 상태 순서, 같은 상태 안에서는 다음 일정이 가까운 순 */
export function sortMyActivities(mine: MyActivity[]) {
  return [...mine].sort(
    (a, b) =>
      STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) ||
      time(a.next.at) - time(b.next.at),
  );
}

/** 지금 모집 중인지: 시작했고(시작이 없으면 이미 열린 것) 마감 전 */
export function isOpen(activity: HomeActivity, now: string) {
  const { from, to } = activity.recruit ?? {};
  return (
    to !== undefined &&
    time(now) < time(to) &&
    (from === undefined || time(from) <= time(now))
  );
}

/** 모집 예정인지: 모집 시작이 아직 오지 않음 */
export function isUpcoming(activity: HomeActivity, now: string) {
  const from = activity.recruit?.from;
  return from !== undefined && time(now) < time(from);
}

/** 지원할 수 있는 활동: 마감이 가까운 순, 같은 날 안에서는 프로그램끼리 붙인다 */
export function openActivities(activities: HomeActivity[], now: string) {
  const to = (a: HomeActivity) => a.recruit!.to!;
  return activities
    .filter((a) => isOpen(a, now))
    .sort(
      (a, b) =>
        dayKeyOf(to(a)).localeCompare(dayKeyOf(to(b))) ||
        a.programId.localeCompare(b.programId) ||
        time(to(a)) - time(to(b)),
    );
}

/** 모집 예정인 활동: 모집 시작이 가까운 순 */
export function upcomingActivities(activities: HomeActivity[], now: string) {
  const from = (a: HomeActivity) => a.recruit!.from!;
  return activities
    .filter((a) => isUpcoming(a, now))
    .sort(
      (a, b) =>
        time(from(a)) - time(from(b)) || a.programId.localeCompare(b.programId),
    );
}

/** 날짜 소제목으로 묶는다(이미 정렬된 목록을 순서대로). at은 묶는 기준 시각 */
export function groupByDay<T>(items: T[], at: (item: T) => string) {
  const groups: { day: string; items: T[] }[] = [];
  for (const item of items) {
    const day = dayKeyOf(at(item));
    const last = groups.at(-1);
    if (last?.day === day) last.items.push(item);
    else groups.push({ day, items: [item] });
  }
  return groups;
}
