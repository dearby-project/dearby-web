import type { Activity, ActivityMeta } from '@dearby/design-system';
import { hostOf, thumbOf } from '@/entities/program';
import {
  coreSeconds,
  discoverLine,
  feedLine,
  type ScheduleLine,
} from '@/shared/core';
import type { ActivitySummary } from '../model/activity';
import type { RowBundle } from '../ui/FeedRow';
import { periodText, placeLine } from './detail';
import { dateOf, ddayPhrase, isFarDday } from './moment';

/** 지난 시리즈 줄의 표시(계약 "지난 기수", 맞춤 대기열의 "지난 기수 · 다음 기수는 팔로우로 알림"과 같은 말) */
export const PAST_LABEL = '지난 기수';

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
 * 일정 줄: 공용 코어가 정한 글자를 놓는다(label 굵게 · value). 남은 날(dday)은 "D-n · label"로 label 자리에 대신 놓는다. 글자를 잘라 내거나 다시 만들지 않는다.
 * spoken은 화면 읽기에 넘기는 한 줄이다(FeedRow가 보이는 글자 대신 읽게 한다)
 */
export type ScheduleMeta = ActivityMeta & { spoken?: string };

/** 목록 행(디자인 시스템 Activity 모양에 일정 줄의 읽는 글을 더한 것) */
export type FeedActivity = Omit<Activity, 'metas'> & { metas: ScheduleMeta[] };

/** 코어의 일정 줄을 행의 메타 줄로. 줄이 없으면 빈 목록 */
const scheduleMetas = (line: ScheduleLine | undefined): ScheduleMeta[] =>
  line
    ? [
        {
          label: line.label,
          // 남은 날은 "D-n · 모집 시작"(14일 넘게 남으면 날짜가 앞서고 값은 비운다)으로 놓는다. 읽는 글(spoken)은 코어가 정한 그대로다
          value:
            line.remaining && isFarDday(line.remaining)
              ? undefined
              : line.value,
          dday: ddayPhrase(line.remaining, line.label, line.value),
          spoken: line.spoken,
        },
      ]
    : [];

/** 행의 일정 줄 밖의 칸(종류 · 썸네일 · 조직 줄 · 이름 · 장소 줄) */
function rowOf(
  activity: ActivitySummary,
  schedule: ScheduleMeta[],
  distanceKm?: number,
): FeedActivity {
  // 반경으로 걸렀으면 장소 줄 끝에 거리를 붙인다("서울 관악구 · 1.2km"). 장소 줄이 없으면 거리만 놓는다
  const base = placeOf(activity);
  const distance =
    distanceKm === undefined ? null : `${distanceKm.toFixed(1)}km`;
  const place = [base, distance].filter(Boolean).join(' · ');
  return {
    id: activity.id,
    kind: activity.program.kind as Activity['kind'],
    thumb: thumbOf(activity.program),
    host: hostOf(activity.program),
    title: activity.name,
    metas: [
      ...schedule,
      ...(place
        ? [{ icon: 'place' as const, label: '장소', value: place }]
        : []),
    ],
  };
}

/**
 * 모집 목록 행(홈 · 전체 목록 · 프로그램 화면). 날짜 소제목 아래라 일정 줄은 시각만 쓴다: 모집 중은 "모집 17:00 마감", 모집 예정은 "모집 00:00 시작"
 * (시각이 없는 마감은 23:59, 시작은 00:00으로 본다), 지난 활동은 "활동 종료"(활동 기간의 끝이 오늘 전) 또는 "모집 마감". 줄을 두지 않는 경우도 있다.
 * 글자는 공용 코어가 정한다(feedLine). status는 그 행이 놓인 묶음이고 nowMin은 지금의 서울 벽시계 분이다
 */
export const feedRow = (
  activity: ActivitySummary,
  status: FeedStatus,
  nowMin: number,
): FeedActivity =>
  rowOf(
    activity,
    scheduleMetas(
      feedLine(
        status,
        activity.recruitment.from,
        activity.recruitment.to,
        activity.period.to?.date,
        coreSeconds(nowMin),
      ),
    ),
  );

/**
 * 날짜 소제목이 없는 목록의 행(발견의 줄과 검색 결과의 활동). 일정 줄에 남은 날을 쓴다: 모집 중은 "모집 마감 D-3"(마감을 모르면 "모집 중"),
 * 모집 예정은 "모집 시작 12월 1일 (화) D-15"(시작을 모르면 "모집 예정"), 모집이 끝났으면 "활동 종료" · "모집 마감".
 * 글자는 공용 코어가 정한다(discoverLine)
 */
export const discoverRow = (
  activity: ActivitySummary & { distanceKm?: number },
  nowMin: number,
): FeedActivity =>
  rowOf(
    activity,
    scheduleMetas(
      discoverLine(
        activity.recruitmentStatus,
        activity.recruitment.from,
        activity.recruitment.to,
        activity.period.to?.date,
        coreSeconds(nowMin),
      ),
    ),
    activity.distanceKm,
  );

/**
 * 발견 목록의 줄(분야 · 지역 목록): 지난 시리즈(recruitmentStatus CLOSED, 대표 회차는 가장 최근 기수)면 마감일(D-n) 대신 "지난 기수"와 그 기수의 때(활동 기간, 없으면 모집 마감일)를 보인다.
 * 이름(title)이 가장 최근 기수의 이름이다. 모집 중 · 예정인 줄은 discoverRow 그대로
 */
export const discoverLineRow = (
  activity: ActivitySummary & { distanceKm?: number },
  nowMin: number,
): FeedActivity => {
  const row = discoverRow(activity, nowMin);
  if (activity.recruitmentStatus !== 'CLOSED') return row;
  const when =
    periodText(activity.period, nowMin) ??
    (activity.recruitment.to
      ? `${dateOf(activity.recruitment.to, nowMin)} 모집 마감`
      : undefined);
  return {
    ...row,
    metas: [
      { label: PAST_LABEL, ...(when ? { value: when } : {}) },
      ...row.metas.filter((meta) => meta.spoken === undefined && meta.icon),
    ],
  };
};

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
