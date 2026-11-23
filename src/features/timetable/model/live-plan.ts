import { minuteAt } from '@/entities/activity';
import {
  minuteOf,
  type MineBlock,
  type MineEntry,
  type TodayCard,
} from '@/entities/timetable';

// 웹 Live 카드의 대상 규칙(계약 02 "Live 카드" · "잠금 화면의 진행 중 표시", iOS TodayLiveActivityController와 같은 규칙).
// 시각은 모두 서울 벽시계 분(entities/activity의 minuteAt과 같은 눈금)이다

/** 그날 첫 일정 시작보다 먼저 저절로 켜지는 시간(분) */
export const LEAD_MINUTES = 30;

/** 항목의 절대 시각(서울 벽시계 분). 날짜를 모르면 칸의 시작 날짜에서 며칠째를 센다 */
export function startMinute(entry: MineEntry, block: MineBlock) {
  if (entry.startAt) return minuteAt(entry.startAt, 'start');
  const from = block.from?.date;
  return from === undefined
    ? undefined
    : minuteAt({ date: from, time: '00:00' }, 'start') + minuteOf(entry.start);
}
export function endMinute(entry: MineEntry, block: MineBlock) {
  if (entry.endAt) return minuteAt(entry.endAt, 'start');
  const from = block.from?.date;
  return from === undefined
    ? undefined
    : minuteAt({ date: from, time: '00:00' }, 'start') + minuteOf(entry.end);
}

/**
 * 칸 하나가 차지하는 시간대(시작, 끝). 항목이 있으면 항목들의 처음과 끝,
 * 시간표가 없는 칸은 전체 시간(시각을 모르는 시작은 00:00, 끝은 23:59). 알 수 없으면 null
 */
export function spanOf(card: TodayCard): [number, number] | null {
  const { block } = card;
  const spans = block.entries.flatMap((entry) => {
    const start = startMinute(entry, block);
    const end = endMinute(entry, block);
    return start !== undefined && end !== undefined && end > start
      ? [[start, end] as const]
      : [];
  });
  if (spans.length > 0)
    return [
      Math.min(...spans.map(([start]) => start)),
      Math.max(...spans.map(([, end]) => end)),
    ];
  if (!block.from) return null;
  const start = minuteAt(block.from, 'start');
  const end = minuteAt(block.to ?? block.from, 'end');
  return end > start ? [start, end] : null;
}

/** 한 활동의 오늘(같은 활동의 칸이 여럿이면 하나로 합친다) */
export type LivePlan = {
  activityId: string;
  activityName: string;
  /** 그날 첫 일정의 시작 · 마지막 일정의 끝 */
  start: number;
  end: number;
  /** 시작 전 · 진행 중(첫 일정 시작부터 마지막 일정 끝까지, 항목 사이 빈 시간 포함) · 끝남 */
  phase: 'before' | 'live' | 'ended';
  /** 카드로 그릴 칸: 진행 중인 칸, 없으면 가장 먼저 시작하는 칸 */
  card: TodayCard;
  /** 그 활동의 모든 칸에서 이미 끝난 항목 가운데 가장 늦게 끝난 시각(없으면 null). 칸 사이 빈 시간의 막대가 여기서 시작한다 */
  passedEnd: number | null;
};

/** 오늘 카드(GET /v1/timetables/me/today)를 활동마다 하나로 묶는다(카드 순서). 취소한 회차는 뺀다 */
export function livePlans(cards: TodayCard[], nowMin: number): LivePlan[] {
  const groups = new Map<string, TodayCard[]>();
  for (const card of cards) {
    if (card.block.cancelled) continue;
    const id = card.block.activityId;
    groups.set(id, [...(groups.get(id) ?? []), card]);
  }
  return [...groups.entries()].flatMap(([activityId, group]) => {
    const spanned = group.flatMap((card) => {
      const span = spanOf(card);
      return span ? [{ card, span }] : [];
    });
    if (spanned.length === 0) return [];
    spanned.sort((a, b) => a.span[0] - b.span[0]);
    const start = spanned[0].span[0];
    const end = Math.max(...spanned.map(({ span }) => span[1]));
    const ended =
      spanned.every(({ card }) => card.state === 'ENDED') || nowMin >= end;
    const live = spanned.some(({ card }) => card.state === 'LIVE');
    const card =
      spanned.find((item) => item.card.state === 'LIVE') ??
      spanned.find((item) => item.card.state === 'BEFORE') ??
      spanned[spanned.length - 1];
    const passed = group.flatMap((item) =>
      item.block.entries
        .map((entry) => endMinute(entry, item.block))
        .filter((at): at is number => at !== undefined && at <= nowMin),
    );
    return [
      {
        activityId,
        activityName: card.card.block.activityName,
        start,
        end,
        phase: ended ? 'ended' : live || nowMin >= start ? 'live' : 'before',
        card: card.card,
        passedEnd: passed.length > 0 ? Math.max(...passed) : null,
      } satisfies LivePlan,
    ];
  });
}

/** 사용자가 누른 것(그날만): on은 미리 켠 활동, off는 자동으로 켜진 것을 끈 활동 */
export type LiveChoices = { on: string[]; off: string[] };

/** 일정이 남은(끝나지 않은) 활동: LIVE 토글을 둘 수 있는 활동 */
export const openPlans = (plans: LivePlan[]) =>
  plans.filter((plan) => plan.phase !== 'ended');

/**
 * 맨 위 Live 카드가 될 활동 = (자동 규칙으로 켜진 것 − 끈 것) ∪ 미리 켠 것. 진행 중인 것, 곧 시작하는 것 순.
 * 자동 규칙은 앱과 같다: 끈 활동을 뺀 열린 활동 가운데 지금 진행 중인 활동, 없으면 가장 먼저 시작하는 활동 하나가
 * 그날 첫 일정 30분 전부터(마지막 일정이 끝날 때까지) 켜진다
 */
export function shownPlans(
  plans: LivePlan[],
  choices: LiveChoices,
  nowMin: number,
): LivePlan[] {
  const open = openPlans(plans);
  const candidates = open.filter(
    (plan) => !choices.off.includes(plan.activityId),
  );
  const target =
    candidates.find((plan) => plan.phase === 'live') ??
    [...candidates].sort((a, b) => a.start - b.start)[0];
  const auto = target && target.start - LEAD_MINUTES <= nowMin ? target : null;
  return open
    .filter((plan) => plan === auto || choices.on.includes(plan.activityId))
    .sort(
      (a, b) =>
        Number(b.phase === 'live') - Number(a.phase === 'live') ||
        a.start - b.start,
    );
}
