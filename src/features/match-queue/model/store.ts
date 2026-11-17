import type { QueryClient } from '@tanstack/react-query';
import { create } from 'zustand';
import { patchQueue } from '../api/queue';
import type { RemovingSignal } from './signals';
import type { QueueBundle, QueueItem } from './types';

/** 진입 화면(㉒-0) → 카드(㉒) → 다 봤을 때(㉒-b) */
type QueueStage = 'intro' | 'cards' | 'end';

/** 오늘 이 기기에서 반응을 남긴 활동(이어 보기). 서버는 항목마다 반응 여부를 주지 않아(bookmarked만) 이 기기가 기억한다 */
type Reacted = { userId: string | null; date: string; ids: string[] };

type QueueState = {
  open: boolean;
  stage: QueueStage;
  /** 지금 카드의 활동 id. null이면 끝 화면이다 */
  current: string | null;
  /** 이번에 진입 화면을 이미 지났는지. 보다 말고 다시 들어오면 카드로 바로 간다 */
  entered: boolean;
  /** 좁은 화면에서 프로그램 화면 시트가 열려 있는지 */
  sheet: boolean;
  /** 지금 카드를 빼는 중(위로 날아가는 중) */
  leaving: boolean;
  /** 더 받기를 눌렀는데 묶음이 그대로였는지(끝 화면이 "오늘 더 고를 활동이 없어요"가 된다) */
  exhausted: boolean;
  reacted: Reacted;
};

const STORAGE_KEY = 'dearby.queue.reacted';
const NO_REACTED: Reacted = { userId: null, date: '', ids: [] };

/** 이 기기에 둔 반응 기록. 막혀 있거나 비면 없는 것으로 본다(이어 보기가 처음 카드부터일 뿐이다) */
function loadReacted(): Reacted {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw
      ? { ...NO_REACTED, ...(JSON.parse(raw) as Reacted) }
      : NO_REACTED;
  } catch {
    return NO_REACTED;
  }
}

function saveReacted(reacted: Reacted) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reacted));
  } catch {
    // 저장하지 못해도 이번 화면 안에서는 기억한다
  }
}

/**
 * 맞춤 대기열의 화면 안 상태. 카드 목록은 서버의 오늘 묶음(api/queue의 useQueue)이고, 여기는 어디를 보고 있는지와 이 기기의 반응 기록이다.
 * 새로 고치면 진입 화면을 지났는지는 잊지만 반응 기록은 남아 반응하지 않은 첫 카드부터 이어 본다
 */
export const useMatchQueue = create<QueueState>()(() => ({
  open: false,
  stage: 'intro',
  current: null,
  entered: false,
  sheet: false,
  leaving: false,
  exhausted: false,
  reacted: NO_REACTED,
}));

/** 그 묶음에 맞는 반응 기록(다른 날 · 다른 회원의 기록이면 비운다) */
function reactedOf(bundle: QueueBundle, userId: string | null) {
  let { reacted } = useMatchQueue.getState();
  if (reacted === NO_REACTED) reacted = loadReacted();
  return reacted.date === bundle.date && reacted.userId === userId
    ? reacted
    : { userId, date: bundle.date, ids: [] };
}

/** 본 수에 든 카드인지: 찜했거나 이 기기에서 반응을 남겼다 */
const counted = (item: QueueItem, ids: string[]) =>
  item.bookmarked || ids.includes(item.activity.id);

/** 반응하지 않은 첫 카드(이어 보기의 시작). 없으면 undefined */
export function firstUnreacted(bundle: QueueBundle, userId: string | null) {
  const { ids } = reactedOf(bundle, userId);
  return bundle.items.find((item) => !counted(item, ids));
}

/**
 * 대기열 카드를 눌렀을 때: 반응하지 않은 첫 카드부터 연다. 남은 카드가 없으면(오늘 묶음이 비었어도) 끝 화면,
 * 오늘 아직 아무 반응도 없고 이번에 처음 들어오면 진입 화면이다
 */
export function openQueue(bundle: QueueBundle, userId: string | null) {
  const reacted = reactedOf(bundle, userId);
  const start = bundle.items.find((item) => !counted(item, reacted.ids));
  const { entered } = useMatchQueue.getState();
  useMatchQueue.setState({
    open: true,
    sheet: false,
    leaving: false,
    exhausted: false,
    reacted,
    current: start?.activity.id ?? null,
    stage: !start
      ? 'end'
      : !entered && bundle.seen === 0 && reacted.ids.length === 0
        ? 'intro'
        : 'cards',
  });
}

/**
 * 닫는다: 시트와 넘기는 중 표시도 함께 닫힌 값으로 돌린다(넘기다 닫았다 다시 열어도 카드가 날아가지 않는다).
 * 홈 · 발견이 내려갈 때(다른 화면으로 감)와 폭이 좁아져 상세 화면으로 보낼 때도 부른다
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
  useMatchQueue.setState({ stage: 'cards', entered: true });
}

/** 카드를 옮긴다(위아래로 넘겼을 때). null이면 끝 화면이고, 위로 되돌아가면 다시 카드다 */
export function goToCard(id: string | null) {
  useMatchQueue.setState({
    current: id,
    stage: id ? 'cards' : 'end',
    leaving: false,
  });
}

/** 반응을 남긴 카드로 기록하고 본 수를 하나 올린다(이미 센 카드면 그대로) */
export function markReacted(client: QueryClient, item: QueueItem) {
  const { reacted } = useMatchQueue.getState();
  const id = item.activity.id;
  if (reacted.ids.includes(id)) return;
  const next = { ...reacted, ids: [...reacted.ids, id] };
  useMatchQueue.setState({ reacted: next });
  saveReacted(next);
  if (item.bookmarked) return;
  patchQueue(client, (bundle) => ({
    ...bundle,
    seen: Math.min(bundle.seen + 1, bundle.totalCount),
  }));
}

/** 찜하거나 찜 취소한 것을 그린다. 지우면 다른 반응이 없는 한 본 수에서 빠진다 */
export function markBookmarked(
  client: QueryClient,
  id: string,
  bookmarked: boolean,
) {
  const { ids } = useMatchQueue.getState().reacted;
  patchQueue(client, (bundle) => {
    const item = bundle.items.find((it) => it.activity.id === id);
    if (!item || item.bookmarked === bookmarked) return bundle;
    const wasCounted = counted(item, ids);
    const items = bundle.items.map((it) =>
      it === item ? { ...it, bookmarked } : it,
    );
    const nowCounted = counted({ ...item, bookmarked }, ids);
    const seen = bundle.seen + Number(nowCounted) - Number(wasCounted);
    return {
      ...bundle,
      items,
      seen: Math.min(Math.max(seen, 0), bundle.totalCount),
    };
  });
}

/**
 * 지금 카드를 묶음에서 뺀다(날아가기가 끝난 뒤). 시리즈 숨기기면 같은 시리즈의 다른 카드도 함께 빠진다.
 * 뺀 카드는 본 수와 전체에서 빠지고(서버가 다음에 읽을 때 거르는 것과 같다), 빈자리에 다음 카드가 올라온다. 남은 카드가 없으면 끝 화면
 */
export function removeCard(
  client: QueryClient,
  item: QueueItem,
  signal: RemovingSignal,
) {
  const { ids } = useMatchQueue.getState().reacted;
  let next: string | null = null;
  patchQueue(client, (bundle) => {
    const gone = (it: QueueItem) =>
      it.activity.id === item.activity.id ||
      (signal === 'HIDE_PROGRAM' && it.program.id === item.program.id);
    const at = bundle.items.findIndex(
      (it) => it.activity.id === item.activity.id,
    );
    next =
      bundle.items.slice(at + 1).find((it) => !gone(it))?.activity.id ?? null;
    const items = bundle.items.filter((it) => !gone(it));
    const lost = bundle.items.filter(
      (it) => gone(it) && counted(it, ids),
    ).length;
    return {
      ...bundle,
      items,
      totalCount: items.length,
      seen: Math.min(Math.max(bundle.seen - lost, 0), items.length),
    };
  });
  goToCard(next);
}

/** 더 받은 뒤: 묶음이 늘었으면 반응하지 않은 첫 카드로, 그대로면 끝 화면에 "오늘 더 고를 활동이 없어요" */
export function afterRefill(
  before: number,
  bundle: QueueBundle,
  userId: string | null,
) {
  const start = firstUnreacted(bundle, userId);
  if (bundle.totalCount <= before || !start)
    return useMatchQueue.setState({ exhausted: true });
  useMatchQueue.setState({ entered: true, exhausted: false });
  goToCard(start.activity.id);
}
