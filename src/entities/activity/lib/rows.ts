import type { Activity } from '@dearby/design-system';
import { hostOf, thumbOf } from '@/entities/program';
import type { ActivitySummary } from '../model/activity';
import type { RowBundle } from '../ui/FeedRow';
import { placeLine } from './detail';
import { timeOf } from './moment';

/** 모집 목록 셋: 지금 모집 중(마감순) · 모집 예정(시작순) · 지난 활동(기준일 최근 순). 홈은 앞의 둘, 프로그램 화면은 셋 */
export type FeedStatus = 'OPEN' | 'UPCOMING' | 'CLOSED';

/**
 * 묶는 기준 날짜(서울 날짜 `yyyy-MM-dd`): 모집 중은 마감 날짜, 모집 예정은 시작 날짜. 서버가 이 순서로 정렬해 준다.
 * 지난 활동은 서버 계약의 기준일(기본 활동 기간의 끝, 시작, 모집 마감, 모집 시작 차례로 처음 있는 날짜)이고 날짜가 하나도 없으면 undefined다
 */
export const feedDay = (activity: ActivitySummary, status: FeedStatus) =>
  status === 'OPEN'
    ? activity.recruitment.to?.date
    : status === 'UPCOMING'
      ? activity.recruitment.from?.date
      : (
          activity.period.to ??
          activity.period.from ??
          activity.recruitment.to ??
          activity.recruitment.from
        )?.date;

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
  today?: string,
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
          : status === 'CLOSED'
            ? closedMetas(activity, today)
            : []),
      ...(place
        ? [{ icon: 'place' as const, label: '장소', value: place }]
        : []),
    ],
  };
}

/**
 * 지난 활동 행의 상태 줄. 서버의 지난 활동 묶음에는 모집이 끝났어도 활동이 진행 중이거나 앞둔 기수가 들어오므로
 * "활동 종료"는 활동 기간의 끝이 오늘(서울) 전일 때만 쓰고, 아니면 모집이 끝났다는 사실만 "모집 마감"으로 쓴다. 둘 다 모르면 줄을 두지 않는다
 */
function closedMetas(activity: ActivitySummary, today?: string) {
  const end = activity.period.to?.date;
  if (end && today && end < today) return [{ label: '활동 종료' }];
  if (activity.recruitment.to) return [{ label: '모집 마감' }];
  return [];
}

/** 구분 줄: 묶음마다 이름과 항목 이름들(값은 줄이지 않는다) */
export const bundlesOf = (activity: ActivitySummary): RowBundle[] =>
  activity.trackGroups.map((group) => ({
    icon: group.icon,
    label: group.name,
    values: group.tracks.map((track) => track.name),
  }));

/**
 * 날짜 소제목으로 묶는다(서버가 정렬한 목록을 순서대로, 쪽을 합친 뒤에 묶어 쪽 경계에서도 이어진다).
 * 날짜가 없는 활동(지난 활동만 해당, 서버가 묶음의 끝에 둔다)은 소제목 없는 묶음(day가 null)으로 끝에 남긴다
 */
export function groupByDay(activities: ActivitySummary[], status: FeedStatus) {
  const groups: { day: string | null; items: ActivitySummary[] }[] = [];
  for (const activity of activities) {
    const day = feedDay(activity, status) ?? null;
    const last = groups.at(-1);
    if (last?.day === day) last.items.push(activity);
    else groups.push({ day, items: [activity] });
  }
  return groups;
}
