import { create } from 'zustand';
import { QUEUE_PROGRAMS, QUEUE_SEEN } from '@/entities/activity';

/** 진입 화면(㉒-0) → 프로그램 카드(㉒) → 다 봤을 때(㉒-b) */
type QueueStage = 'intro' | 'cards' | 'end';

type QueueState = {
  open: boolean;
  stage: QueueStage;
  /** 지금 카드의 자리(0부터) */
  index: number;
  /** 오늘 본 카드 수. 지금 보고 있는 카드까지 센다(시안 ①의 "3개 봤어요"와 ㉒의 "3 / 7") */
  seen: number;
  /** 이번에 진입 화면을 이미 지났는지. 보다 말고 다시 들어오면 카드로 바로 간다 */
  entered: boolean;
  /** 좁은 화면에서 프로그램 화면 시트가 열려 있는지 */
  sheet: boolean;
  /** 카드를 넘기는 중(위로 날아가는 중) */
  leaving: boolean;
};

/**
 * 맞춤 대기열의 화면 안 상태. 서버에 대기열 API가 없어 예시 프로그램(entities/activity의 QUEUE_PROGRAMS)과 이 상태로만 움직인다.
 * 새로 고치면 처음으로 돌아간다
 */
export const useMatchQueue = create<QueueState>()(() => ({
  open: false,
  stage: 'intro',
  index: Math.max(QUEUE_SEEN - 1, 0),
  seen: QUEUE_SEEN,
  entered: false,
  sheet: false,
  leaving: false,
}));

export const QUEUE_TOTAL = QUEUE_PROGRAMS.length;

/** 홈 카드를 눌렀을 때: 다 봤으면 끝 화면, 처음이면 진입 화면, 보다 말았으면 카드 */
export function openQueue() {
  useMatchQueue.setState(({ seen, index, entered }) => ({
    open: true,
    sheet: false,
    leaving: false,
    stage:
      seen >= QUEUE_TOTAL && index >= QUEUE_TOTAL
        ? 'end'
        : entered
          ? 'cards'
          : 'intro',
  }));
}

/**
 * 닫는다: 시트와 넘기는 중 표시도 함께 닫힌 값으로 돌린다(넘기다 닫았다 다시 열어도 카드가 날아가지 않는다).
 * 홈이 내려갈 때(다른 화면으로 감)와 폭이 좁아져 상세 화면으로 보낼 때도 부른다. 본 수와 지금 카드는 남는다
 */
export function closeQueue() {
  useMatchQueue.setState({ open: false, sheet: false, leaving: false });
}

export function setQueueSheet(sheet: boolean) {
  useMatchQueue.setState({ sheet });
}

export function setQueueLeaving(leaving: boolean) {
  useMatchQueue.setState({ leaving });
}

/** 진입 화면의 "첫 카드 보기" */
export function startCards() {
  useMatchQueue.setState(({ index, seen }) => ({
    stage: 'cards',
    entered: true,
    seen: Math.max(seen, index + 1),
  }));
}

/** 다음 카드로. 마지막 장을 넘기면 끝 화면 */
export function nextCard() {
  useMatchQueue.setState(({ index, seen }) => {
    const next = index + 1;
    return next >= QUEUE_TOTAL
      ? { index: next, stage: 'end', leaving: false }
      : { index: next, seen: Math.max(seen, next + 1), leaving: false };
  });
}

/** 끝 화면의 "더 받기". 새 분량을 줄 서버가 없어 예시 분량을 처음부터 다시 돈다 */
export function refillQueue() {
  useMatchQueue.setState({ stage: 'cards', index: 0, seen: 1, entered: true });
}
