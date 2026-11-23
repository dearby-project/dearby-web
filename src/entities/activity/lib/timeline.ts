import { formatRepeat } from '@dearby/design-system';
import {
  isOnline,
  type MomentRange,
  type Place,
  type Schedule,
} from '../model/activity';
import type {
  ActivityTimeline,
  Selection,
  SelectionStage,
} from '../model/timeline';
import { dateOf as calendarDate } from './date-text';
import { joinParts, placeTextOf, spanText, whenOf } from './detail';
import { dateOf, ddayAt, ddayLabel, minuteAt } from './moment';
import { repeatRuleOf } from './repeat';

/** 타임라인의 한 줄(디자인 시스템 Timeline.Item의 item). dim이면 흐리게 둔다(탈락 뒤의 단계) */
export type TimelineRow = {
  id: string;
  title: string;
  when: string;
  dday?: string;
  dim?: boolean;
};

/** 지원자(지원함으로 담은 내 구분)의 선발 과정인지: 단계에 내 진행 상태가 붙어 있다 */
export const isApplicant = (selection: Selection) =>
  selection.stages.some((stage) => stage.status !== null);

/** 선발을 모두 지난 확정된 참가자인지(모든 단계가 PASSED). 이때는 선발 과정을 보이지 않는다(계약 "선발 단계") */
export const isConfirmed = (selection: Selection) =>
  selection.stages.length > 0 &&
  selection.stages.every((stage) => stage.status === 'PASSED');

/** 탈락을 남긴 단계. 없으면 undefined */
export const failedStage = (selection: Selection) =>
  selection.stages.find((stage) => stage.status === 'FAILED');

/** 지금 단계 */
export const currentStage = (selection: Selection) =>
  selection.stages.find((stage) => stage.id === selection.currentStageId) ??
  selection.stages.find((stage) => stage.status === 'CURRENT');

/** 단계의 날짜 글: 진행 일시 · 기간, 뒤에 "2월 4일 (목) 발표". 날짜를 가렸거나 모르면 빈 글 */
export function stageWhen(stage: SelectionStage, nowMin: number) {
  const announced = stage.announcement && spanText(stage.announcement, nowMin);
  return joinParts([
    ...stage.steps.map((step) => spanText(step, nowMin)),
    announced && `${announced} 발표`,
  ]);
}

const STATUS_NOTE = { PASSED: '합격', FAILED: '불합격' } as const;

/**
 * 날짜 목록의 단계 줄(계약 "선발 단계": 펼친 목록에는 지원자의 상태를 겹쳐 보여 준다).
 * 지난 단계에는 "합격", 탈락한 단계에는 "불합격", 지금 단계에는 결과를 기다리는 중인지와 다음 날짜까지 남은 날을 붙이고, 탈락 뒤의 단계는 흐리게 둔다.
 * 방문자와 다른 구분을 둘러볼 때(status null)는 날짜만이다
 */
export function stageRows(selection: Selection, nowMin: number): TimelineRow[] {
  const failed = failedStage(selection) !== undefined;
  return selection.stages.map((stage) => {
    const current = stage.status === 'CURRENT';
    const note =
      stage.status === 'PASSED' || stage.status === 'FAILED'
        ? STATUS_NOTE[stage.status]
        : current && selection.awaitingResult
          ? '결과를 기다리고 있어요'
          : undefined;
    return {
      id: stage.id,
      title: stage.name,
      when: joinParts([stageWhen(stage, nowMin), note]),
      dday: current ? nextDdayLabel(selection, nowMin) : undefined,
      dim: failed && stage.status === 'UPCOMING',
    };
  });
}

/** 다음 날짜까지 남은 시간(`D-3`). 발표는 그날이 끝날 때까지, 진행 일정은 시작까지 센다. 지났거나 모르면 없다 */
export function nextDday({ next }: Selection, nowMin: number) {
  if (!next) return undefined;
  return ddayAt(
    minuteAt(next.at, next.kind === 'ANNOUNCEMENT' ? 'end' : 'start'),
    nowMin,
  );
}

/** 다음 날짜 배지 글: "D-3 · 발표"(진행 일정이면 "D-3 · 일정", 14일 넘게 남으면 날짜가 앞선다). 지났거나 모르면 없다 */
export function nextDdayLabel(selection: Selection, nowMin: number) {
  const { next } = selection;
  if (!next) return undefined;
  return ddayLabel(
    nextDday(selection, nowMin),
    next.kind === 'ANNOUNCEMENT' ? '발표' : '일정',
    next.at,
    nowMin,
  );
}

/** 다음 날짜 한 줄: "2월 4일 (목) 발표 예정" · "1월 30일 (토) 14:00 예정". 모르면 없다 */
export function nextText({ next }: Selection, nowMin: number) {
  if (!next) return undefined;
  const day = dateOf(next.at, nowMin);
  return next.kind === 'ANNOUNCEMENT'
    ? `${day} 발표 예정`
    : `${day}${next.at.time ? ` ${next.at.time}` : ''} 예정`;
}

/**
 * 접힌 선발 과정의 지금 상태 한 줄: "코딩테스트 결과를 기다리고 있어요" · "코딩테스트 단계예요" · "서류에서 불합격했어요".
 * 단계가 하나뿐이면 "승인 대기"다(계약: 막대 없이 "승인 대기"만)
 */
export function statusText(selection: Selection) {
  const failed = failedStage(selection);
  if (failed) return `${failed.name}에서 불합격했어요`;
  if (selection.stages.length === 1) return '승인 대기';
  const current = currentStage(selection);
  if (!current) return '선발 중이에요';
  return selection.awaitingResult
    ? `${current.name} 결과를 기다리고 있어요`
    : `${current.name} 단계예요`;
}

/** 화면 읽기에 넘기는 진행 막대의 한 줄: "3단계 중 2단계, 코딩테스트, 결과 대기" */
export function progressLabel(selection: Selection) {
  const { stages } = selection;
  const failed = failedStage(selection);
  const stage = failed ?? currentStage(selection);
  if (!stage) return `선발 ${stages.length}단계`;
  const head = `${stages.length}단계 중 ${stages.indexOf(stage) + 1}단계, ${stage.name}`;
  return failed
    ? `${head}, 불합격`
    : `${head}, ${selection.awaitingResult ? '결과 대기' : '진행 중'}`;
}

/** 반복 일정 한 줄: "매주 월~금 10:00 ~ 18:00" */
function repeatText({ repeat, from, to }: Schedule) {
  if (!repeat || !from) return '';
  const time = from.time
    ? to?.time
      ? ` ${from.time} ~ ${to.time}`
      : ` ${from.time}`
    : '';
  return `${formatRepeat(repeatRuleOf(repeat), calendarDate(from.date) as Date)}${time}`;
}

/**
 * 일정 카드의 "활동" 구간(시안 "일정"): 개강(활동 기간의 시작) → 활동 일정(서버가 준 순서. 반복이 있는 것은 "매주 월~금 10:00 ~ 18:00",
 * 하나뿐이면 이름을 "정규 일정"으로, 반복이 없는 것은 날짜 줄) → 수료(활동 기간의 끝). 모르는 것은 줄을 두지 않는다
 */
export function activityRows(
  period: MomentRange | null,
  schedules: Schedule[],
  nowMin: number,
  /** 일정마다 장소가 다른 활동이면 활동 장소(일정 줄에 일정의 실제 장소를 붙인다) */
  activityPlace?: { place: Place | null },
): TimelineRow[] {
  const regular = schedules.filter((schedule) => schedule.repeat);
  return [
    ...(period?.from
      ? [{ id: 'start', title: '개강', when: dateOf(period.from, nowMin) }]
      : []),
    ...schedules.map((schedule) =>
      schedule.repeat
        ? {
            id: schedule.id,
            title: regular.length === 1 ? '정규 일정' : schedule.title,
            when: joinParts([
              repeatText(schedule),
              placeTextOf(schedule, activityPlace),
              isOnline(schedule) && '온라인',
            ]),
          }
        : {
            id: schedule.id,
            title: schedule.title,
            when: whenOf(schedule, nowMin, activityPlace),
            // 보강(계약 "보강은 일정을 하나 따로 추가하고 보강으로 표시")
            dday: schedule.makeup ? '보강' : undefined,
          },
    ),
    ...(period?.to
      ? [{ id: 'end', title: '수료', when: dateOf(period.to, nowMin) }]
      : []),
  ];
}

/** 고른 항목의 이름을 묶음 순서대로 이은 글: "서울 · AI 과정". 고른 것이 없으면 빈 글 */
export const chosenTrackText = ({ trackChoice }: ActivityTimeline) =>
  trackChoice.groups
    .flatMap((group) =>
      group.tracks.filter((track) => trackChoice.trackIds.includes(track.id)),
    )
    .map((track) => track.name)
    .join(' · ');
