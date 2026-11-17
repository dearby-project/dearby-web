import type { Activity } from '@dearby/design-system';
import { ddayAt, minuteAt, placeLine } from '@/entities/activity';
import { hostOf, thumbOf } from '@/entities/program';
import type { MyActivity } from '../model/types';

const STATUS = {
  PARTICIPATING: 'participating',
  WAITING: 'waiting',
  SELECTING: 'selecting',
  // 확인 기다리는 중: 선발 중과 같은 글리프(서버는 홈의 지원 중과 가른다)
  AWAITING_CONFIRMATION: 'selecting',
  BOOKMARKED: 'applying',
  ENDED: 'ended',
} as const;

const NEXT_LABEL = {
  RECRUITMENT_START: '모집 시작',
  RECRUITMENT_END: '모집 마감',
  PERIOD_START: '활동 시작',
  PERIOD_END: '활동 종료',
} as const;

/** 다음 일정의 이름과 D-day 글자(이미 지났거나 모르면 null). 홈 행의 일정 줄과 내 활동 카드 배지가 쓴다 */
export function nextOf(mine: MyActivity, nowMin: number) {
  const { next } = mine;
  const label =
    next &&
    (next.type === 'SCHEDULE'
      ? mine.resolved.schedules.find((s) => s.id === next.scheduleId)?.title
      : NEXT_LABEL[next.type]);
  if (!next || !label) return null;
  return {
    label,
    dday: ddayAt(
      minuteAt(
        next.at,
        next.type === 'RECRUITMENT_END' || next.type === 'PERIOD_END'
          ? 'end'
          : 'start',
      ),
      nowMin,
    ),
  };
}

/**
 * 홈 내 활동 행(시안 ①): 상태 글리프, 종류 · 썸네일 · 조직 줄은 프로그램, 다음 일정 줄(이름과 D-day), 장소 줄은 해석된 장소.
 * 승인 대기(앱 참여 신청)는 서버가 선발 중으로 주어 같은 글리프다
 */
export function myRow(mine: MyActivity, nowMin: number): Activity {
  const { activity } = mine;
  const next = nextOf(mine, nowMin);
  const place = placeLine(mine.resolved.place);
  return {
    id: activity.id,
    kind: activity.program.kind as Activity['kind'],
    status: mine.status ? STATUS[mine.status] : undefined,
    thumb: thumbOf(activity.program),
    host: hostOf(activity.program),
    title: activity.name,
    metas: [
      ...(next ? [next] : []),
      ...(place
        ? [{ icon: 'place' as const, label: '장소', value: place }]
        : []),
      // 수료(V61): 본인이 남긴 수료는 그렇다고 적는다
      ...(mine.completion
        ? [
            {
              icon: 'check' as const,
              label: '수료',
              ...(mine.completion.recordedBy === 'SELF' && {
                value: '본인이 기록함',
              }),
            },
          ]
        : []),
    ],
  };
}

const HISTORY_STATUS = {
  PARTICIPATING: '참여 중',
  WAITING: '시작 전',
  ENDED: '끝남',
} as const;

/** 활동 이력 한 줄의 보조 줄: 상태 · 수료(본인이 남겼으면 "본인이 기록함") */
export function historySubtitle(mine: MyActivity) {
  const status =
    mine.status === 'PARTICIPATING' ||
    mine.status === 'WAITING' ||
    mine.status === 'ENDED'
      ? HISTORY_STATUS[mine.status]
      : null;
  return (
    [
      status,
      mine.completion && '수료',
      mine.completion?.recordedBy === 'SELF' && '본인이 기록함',
    ]
      .filter(Boolean)
      .join(' · ') || undefined
  );
}
