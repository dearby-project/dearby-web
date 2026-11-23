import { formatRepeat, type ActivityDetailData } from '@dearby/design-system';
import { hostOf } from '@/entities/program';
import {
  isOnline,
  type ActivityRecord,
  type MomentRange,
  type Place,
  type Schedule,
} from '../model/activity';
import {
  chooseText,
  groupsAdding,
  groupsChanging,
  groupsReplacing,
} from './choices';
import { dateOf as calendarDate } from './date-text';
import { dateOf, ddayAt, ddayLabel, minuteAt, timeOf } from './moment';
import { repeatRuleOf } from './repeat';
import {
  effectivePlace,
  placeGroupsOf,
  placeName,
  type PlaceUse,
} from './schedule-place';

/** 일정 카드의 한 줄. id는 목록의 key다(같은 제목이 겹칠 수 있다) */
export type ScheduleRow = {
  id: string;
  title: string;
  when: string;
  dday?: string;
};
export type ScheduleGroup = { title: string; items: ScheduleRow[] };

/** 일정 줄의 조각을 가운뎃점으로 잇는다. 빈 조각은 빼고 같은 낱말은 한 번만(장소 이름이 "온라인"이고 링크도 있을 때) */
export const joinParts = (parts: (string | false | null | undefined)[]) =>
  [...new Set(parts)].filter(Boolean).join(' · ');

/** 목록 행과 상세 머리의 장소 한 줄: 짧은 꼴, 없으면 이름, 없으면 주소 */
export const placeLine = (place: Place | null) =>
  place?.short ?? place?.name ?? place?.address ?? undefined;

/** 모집 줄: "11월 9일 (월) 17:00 마감" · "… 시작" · "… ~ …" */
export function recruitText({ from, to }: MomentRange, nowMin: number) {
  if (from && to)
    return `${dateOf(from, nowMin)} ~ ${dateOf(to, nowMin)} ${timeOf(to, 'end')}`;
  if (to) return `${dateOf(to, nowMin)} ${timeOf(to, 'end')} 마감`;
  if (from) return `${dateOf(from, nowMin)} ${timeOf(from, 'start')} 시작`;
  return undefined;
}

/** 활동 기간 줄. 한쪽만 알면 "시작" · "종료"를 붙인다 */
export function periodText({ from, to }: MomentRange, nowMin: number) {
  if (from && to) return `${dateOf(from, nowMin)} ~ ${dateOf(to, nowMin)}`;
  if (from) return `${dateOf(from, nowMin)} 시작`;
  if (to) return `${dateOf(to, nowMin)} 종료`;
  return undefined;
}

/** 모집 D-day: 모집 중이면 마감까지, 모집 예정이면 시작까지. 이미 지났으면 없다 */
export function recruitDday(
  {
    recruitmentStatus,
    recruitment,
  }: Pick<ActivityRecord, 'recruitmentStatus' | 'recruitment'>,
  nowMin: number,
) {
  if (recruitmentStatus === 'OPEN' && recruitment.to)
    return ddayAt(minuteAt(recruitment.to, 'end'), nowMin);
  if (recruitmentStatus === 'UPCOMING' && recruitment.from)
    return ddayAt(minuteAt(recruitment.from, 'start'), nowMin);
  return undefined;
}

/**
 * 모집 D-day 배지 글: "D-n · 마감"(모집 예정이면 "D-n · 모집 시작", 14일 넘게 남으면 날짜가 앞선다, 0일은 "오늘 · 마감").
 * 모집 중이면 마감까지, 모집 예정이면 시작까지. 이미 지났으면 없다
 */
export function recruitDdayLabel(
  activity: Pick<ActivityRecord, 'recruitmentStatus' | 'recruitment'>,
  nowMin: number,
) {
  const { recruitmentStatus, recruitment } = activity;
  const target =
    recruitmentStatus === 'UPCOMING' ? recruitment.from : recruitment.to;
  if (!target) return undefined;
  return ddayLabel(
    recruitDday(activity, nowMin),
    recruitmentStatus === 'UPCOMING' ? '모집 시작' : '마감',
    target,
    nowMin,
  );
}

/** 일정 한 줄의 날짜 글: 글자 날짜는 그대로, 하루 안의 시간 범위는 "14:00 ~ 16:00". 날짜를 모르면 빈 글 */
export function spanText(
  { from, to, dateLabel }: Pick<Schedule, 'from' | 'to' | 'dateLabel'>,
  nowMin: number,
) {
  if (dateLabel) return dateLabel;
  if (!from) return '';
  const start = `${dateOf(from, nowMin)}${from.time ? ` ${from.time}` : ''}`;
  if (!to) return start;
  if (to.date === from.date) return to.time ? `${start} ~ ${to.time}` : start;
  return `${start} ~ ${dateOf(to, nowMin)}${to.time ? ` ${to.time}` : ''}`;
}

/** 일정의 날짜 · 시각 글(장소 · 온라인 없이): 반복이면 "매주 월·목 20:00 ~ 22:00 · 다음 11월 16일 (월)", 아니면 날짜 글 */
export function whenText(schedule: Schedule, nowMin: number) {
  const { from, to, repeat, occurrences } = schedule;
  const time = from?.time
    ? to?.time
      ? `${from.time} ~ ${to.time}`
      : from.time
    : '';
  const next = occurrences?.[0]?.from;
  const when =
    repeat && from
      ? [
          `${formatRepeat(repeatRuleOf(repeat), calendarDate(from.date) as Date)}${time ? ` ${time}` : ''}`,
          next && `다음 ${dateOf(next, nowMin)}`,
        ]
      : [spanText(schedule, nowMin)];
  return joinParts(when);
}

/**
 * 일정 줄에 붙이는 장소 글(계약 "일정마다 장소가 달라요"). 일정마다 장소가 다른 활동(`place`를 준 때)에서만 일정의 실제 장소
 * (일정 장소, 없으면 활동 장소)의 이름이고, 그 밖에는 지금처럼 일정에 적은 장소만(활동 장소를 줄마다 되풀이하지 않는다)
 */
export function placeTextOf(
  schedule: Pick<Schedule, 'place' | 'onlineUrl' | 'online'>,
  activityPlace?: { place: Place | null },
) {
  if (!activityPlace) return placeLine(schedule.place);
  return (
    placeName(
      effectivePlace(schedule.place, isOnline(schedule), activityPlace.place),
    ) || undefined
  );
}

/** 장소 시트의 일정 줄: 장소가 바뀐 회차는 그 회차의 제목과 날짜 · 시각, 일정은 일정의 제목과 날짜 글 */
export function placeUseLine(use: PlaceUse, nowMin: number) {
  const { schedule, change } = use;
  if (!change)
    return { title: schedule.title, when: whenText(schedule, nowMin) };
  const from = change.fromTime ?? schedule.from?.time;
  const to = change.toTime ?? schedule.to?.time;
  return {
    title: change.title ?? schedule.title,
    when: [
      dateOf({ date: change.date, time: null }, nowMin),
      from && (to ? `${from} ~ ${to}` : from),
    ]
      .filter(Boolean)
      .join(' '),
  };
}

/**
 * 일정 한 줄(#118): 반복이면 "매주 월·목 20:00 ~ 22:00 · 다음 11월 16일 (월)"(다음 회차는 서버가 펼친 가까운 회차의 첫째,
 * 없으면 요약만), 아니면 날짜 글. 뒤에 일정의 장소와 온라인을 붙인다(일정에 없으면 줄마다 활동 장소를 되풀이하지 않는다.
 * 일정마다 장소가 다른 활동은 activityPlace를 받아 일정의 실제 장소를 붙인다)
 */
export function whenOf(
  schedule: Schedule,
  nowMin: number,
  activityPlace?: { place: Place | null },
) {
  return joinParts([
    whenText(schedule, nowMin),
    placeTextOf(schedule, activityPlace),
    isOnline(schedule) && '온라인',
  ]);
}

/**
 * 일정 카드의 묶음: 선발 과정(모집 한 줄 + 선발 일정) · 활동 일정. 순서는 서버가 준 대로다.
 * 항목이 대신하는 기본 일정은 날짜 대신 어떤 묶음을 골라야 보이는지 안내하고(표시 규칙),
 * 더하는 일정을 가진 항목이 있으면 카드 아래에 어떤 묶음을 골라야 보이는지 안내한다(기본 일정이 없으면 모집 줄만 남는다, 시안 ③-h)
 */
export function scheduleGroupsOf(
  activity: ActivityRecord,
  nowMin: number,
): { groups: ScheduleGroup[]; note?: string } {
  const { recruitment, schedules } = activity;
  const perPlace =
    placeGroupsOf(schedules, activity.place).length > 1
      ? { place: activity.place }
      : undefined;
  const row = (schedule: Schedule): ScheduleRow => {
    const replacing = groupsReplacing(activity, schedule.id);
    return {
      id: schedule.id,
      title: schedule.title,
      when: replacing.length
        ? chooseText(replacing, '볼 수 있는 일정이에요')
        : whenOf(schedule, nowMin, perPlace),
    };
  };
  const recruit = recruitText(recruitment, nowMin);
  const selection: ScheduleRow[] = [
    ...(recruit
      ? [
          {
            id: 'recruitment',
            title:
              recruitment.from && recruitment.to
                ? '모집'
                : recruitment.to
                  ? '모집 마감'
                  : '모집 시작',
            when: recruit,
            dday: recruitDdayLabel(activity, nowMin),
          },
        ]
      : []),
    ...schedules.filter((s) => s.phase === 'SELECTION').map(row),
  ];
  const doing = schedules.filter((s) => s.phase === 'ACTIVITY').map(row);
  const adding = groupsAdding(activity);
  return {
    groups: [
      { title: '선발 과정', items: selection },
      { title: '활동 일정', items: doing },
    ].filter((group) => group.items.length > 0),
    // 고르지 않은 묶음은 더하는 일정을 늘 바꾼다: 기본 일정이 없으면 일정을 볼 수 있다는, 있으면 더 있다는 안내
    note:
      adding.length > 0
        ? chooseText(
            adding,
            schedules.length === 0
              ? '일정을 볼 수 있어요'
              : '더 볼 수 있는 일정이 있어요',
          )
        : undefined,
  };
}

/** 앱에서 참여하는 활동(INSTANT · APPROVAL)인지. 그런 활동은 바깥 신청 버튼이 없다(참여 흐름은 #126) */
export function joinsInApp({ joinMode }: Pick<ActivityRecord, 'joinMode'>) {
  return joinMode === 'INSTANT' || joinMode === 'APPROVAL';
}

/**
 * 정원 줄(둘째 시안 L②-a): "8명 · 최소 4명", 최소 인원만 있으면 "최소 4명". 앱 참여에만 있다.
 * 시안의 "n자리 남음"은 승인된 수가 공개 응답에 없어 그리지 않는다. 개설자(참여자를 보는 사람)는 승인된 수를 알아 "3 / 8명 · 최소 4명"(#127)
 */
function capacityText(
  { capacity, minParticipants }: ActivityRecord,
  approved?: number,
) {
  return (
    [
      capacity !== null &&
        (approved === undefined
          ? `${capacity}명`
          : `${approved} / ${capacity}명`),
      minParticipants !== null && `최소 ${minParticipants}명`,
    ]
      .filter(Boolean)
      .join(' · ') || undefined
  );
}

/** 디자인 시스템 ActivityDetail의 머리 · 메타에 넘기는 모양. 구분이 바꾸는 칸은 값 대신 안내를 쓴다 */
export function detailOf(
  activity: ActivityRecord,
  nowMin: number,
  approved?: number,
): ActivityDetailData {
  const { program, recruitment, period, place } = activity;
  const placePending = groupsChanging(activity, 'place');
  const periodPending = groupsChanging(activity, 'period');
  const recruit = recruitText(recruitment, nowMin);
  const periodValue = periodPending.length
    ? chooseText(periodPending)
    : periodText(period, nowMin);
  const placeValue = placePending.length
    ? chooseText(placePending)
    : placeLine(place);
  return {
    // 디자인 시스템 종류 목록에 없는 종류는 화면에서 KindText로 따로 그린다
    kind: program.kind as ActivityDetailData['kind'],
    host: hostOf(program),
    title: activity.name,
    cover: program.cover?.url,
    dday: recruitDdayLabel(activity, nowMin),
    state:
      activity.recruitmentStatus === 'OPEN'
        ? '모집 중'
        : activity.recruitmentStatus === 'UPCOMING'
          ? '모집 예정'
          : undefined,
    metas: [
      ...(recruit ? [{ label: '모집', value: recruit }] : []),
      ...(periodValue
        ? [{ icon: 'clock' as const, label: '활동', value: periodValue }]
        : []),
      ...(placeValue
        ? [{ icon: 'place' as const, label: '장소', value: placeValue }]
        : []),
      ...(capacityText(activity, approved)
        ? [
            {
              icon: 'group' as const,
              label: '정원',
              value: capacityText(activity, approved),
            },
          ]
        : []),
    ],
    schedule: [],
  };
}
