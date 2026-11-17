import { create } from 'zustand';
import { QUEUE_PROGRAMS, QUEUE_SEEN } from '@/entities/activity';

/** 진입 화면(㉒-0) → 프로그램 카드(㉒) → 다 봤을 때(㉒-b) */
type QueueStage = 'intro' | 'cards' | 'end';

type QueueState = {
  open: boolean;
  stage: QueueStage;
  /** 지금 카드의 자리(QUEUE_PROGRAMS 안의 자리, 0부터). QUEUE_TOTAL이면 끝 화면이다 */
  index: number;
  /** 관심 없음 · 덜 보기 · 숨기기로 뺀 프로그램 id. 넘김 목록에서 빠져 위로 되돌아가도 나오지 않는다 */
  removed: string[];
  /** 오늘 본 카드 수. 지금 보고 있는 카드까지 센다(시안 ①의 "3개 봤어요"와 ㉒의 "3 / 7") */
  seen: number;
  /** 이번에 진입 화면을 이미 지났는지. 보다 말고 다시 들어오면 카드로 바로 간다 */
  entered: boolean;
  /** 좁은 화면에서 프로그램 화면 시트가 열려 있는지 */
  sheet: boolean;
  /** 지금 카드를 빼는 중(위로 날아가는 중) */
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
  removed: [],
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

/** 넘김 목록에 남은 카드의 자리(QUEUE_PROGRAMS 안의 자리). 끝 화면은 이 뒤 한 장이다 */
export function remainingOf(removed: string[]) {
  return QUEUE_PROGRAMS.flatMap((p, i) => (removed.includes(p.id) ? [] : [i]));
}

/**
 * 카드를 옮긴다(위아래로 넘겼을 때). QUEUE_TOTAL이면 끝 화면이고, 위로 되돌아가면 다시 카드다
 */
export function goToCard(index: number) {
  useMatchQueue.setState(({ seen }) =>
    index >= QUEUE_TOTAL
      ? { index: QUEUE_TOTAL, stage: 'end', leaving: false }
      : {
          index,
          stage: 'cards',
          seen: Math.max(seen, index + 1),
          leaving: false,
        },
  );
}

/** 지금 카드를 뺀다(날아가기가 끝난 뒤). 빈자리에 다음 카드가 올라오고, 남은 카드가 없으면 끝 화면 */
export function removeCard() {
  const { index, removed } = useMatchQueue.getState();
  const program = QUEUE_PROGRAMS[index];
  if (!program) return;
  const next = [...removed, program.id];
  useMatchQueue.setState({ removed: next });
  goToCard(remainingOf(next).find((i) => i > index) ?? QUEUE_TOTAL);
}

/** 끝 화면의 "더 받기". 새 분량을 줄 서버가 없어 예시 분량을 처음부터 다시 돈다 */
export function refillQueue() {
  useMatchQueue.setState({
    stage: 'cards',
    index: 0,
    seen: 1,
    removed: [],
    entered: true,
  });
}
