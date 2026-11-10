import type { Activity } from '@dearby/design-system';
import { hostOf, thumbOf } from '@/entities/program';
import {
  placeLine,
  timeOf,
  type ActivitySummary,
  type RowBundle,
} from '@/entities/activity';

/** 홈의 모집 목록 두 개: 지금 모집 중(마감순) · 모집 예정(시작순) */
export type FeedStatus = 'OPEN' | 'UPCOMING';

/** 묶는 기준 날짜(서울 날짜 `yyyy-MM-dd`): 모집 중은 마감 날짜, 모집 예정은 시작 날짜. 서버가 이 순서로 정렬해 준다 */
export const feedDay = (activity: ActivitySummary, status: FeedStatus) =>
  (status === 'OPEN' ? activity.recruitment.to : activity.recruitment.from)
    ?.date;

/**
 * 장소 줄(시안 "행은 하나"): 장소를 덮어쓰는 항목이 있는 묶음이 있으면 "캠퍼스별로 달라요"(둘 이상이면 "캠퍼스·트랙별로"),
 * 없으면 기본 장소의 짧은 꼴
 */
function placeOf(activity: ActivitySummary) {
  const changing = activity.trackGroups
    .filter((group) => group.tracks.some((track) => track.place !== null))
    .map((group) => group.name);
  return changing.length > 0
    ? `${changing.join('·')}별로 달라요`
    : placeLine(activity.place);
}

/**
 * 모집 목록 행(디자인 시스템 Activity 모양). 날짜 소제목 아래라 일정 줄은 시각만 쓴다:
 * 모집 중은 "17:00 마감", 모집 예정은 "00:00 시작"(시각이 없는 마감은 23:59, 시작은 00:00으로 본다).
 * 내 활동의 상태 글리프는 내 활동이 서버에 생긴 뒤에(#104) 붙인다
 */
export function feedRow(
  activity: ActivitySummary,
  status: FeedStatus,
): Activity {
  const { from, to } = activity.recruitment;
  const place = placeOf(activity);
  return {
    id: activity.id,
    kind: activity.program.kind as Activity['kind'],
    thumb: thumbOf(activity.program),
    host: hostOf(activity.program),
    title: activity.name,
    metas: [
      ...(status === 'OPEN' && to
        ? [{ label: '모집', value: `${timeOf(to, 'end')} 마감` }]
        : status === 'UPCOMING' && from
          ? [{ label: '모집', value: `${timeOf(from, 'start')} 시작` }]
          : []),
      ...(place
        ? [{ icon: 'place' as const, label: '장소', value: place }]
        : []),
    ],
  };
}

/** 구분 줄: 묶음마다 이름과 항목 이름들(값은 줄이지 않는다) */
export const bundlesOf = (activity: ActivitySummary): RowBundle[] =>
  activity.trackGroups.map((group) => ({
    icon: group.icon,
    label: group.name,
    values: group.tracks.map((track) => track.name),
  }));

/** 날짜 소제목으로 묶는다(서버가 정렬한 목록을 순서대로, 쪽을 합친 뒤에 묶어 쪽 경계에서도 이어진다) */
export function groupByDay(activities: ActivitySummary[], status: FeedStatus) {
  const groups: { day: string; items: ActivitySummary[] }[] = [];
  for (const activity of activities) {
    const day = feedDay(activity, status);
    if (!day) continue;
    const last = groups.at(-1);
    if (last?.day === day) last.items.push(activity);
    else groups.push({ day, items: [activity] });
  }
  return groups;
}
