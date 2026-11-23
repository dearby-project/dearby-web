import type { QueryClient } from '@tanstack/react-query';
import { create } from 'zustand';
import { patchQueue } from '../api/queue';
import type { QueueBundle, QueueItem } from './types';

/** 진입 화면(㉒-0) → 카드(㉒) → 다 봤을 때(㉒-b) */
type QueueStage = 'intro' | 'cards' | 'end';

type QueueState = {
  open: boolean;
  stage: QueueStage;
  /** 지금 카드의 시리즈 id(program.id, 카드 하나가 시리즈 하나다. 대표 활동은 바뀔 수 있어 활동 id로 가리지 않는다). null이면 끝 화면이다 */
  current: string | null;
  /** 이번에 진입 화면을 이미 지났는지. 보다 말고 다시 들어오면 카드로 바로 간다 */
  entered: boolean;
  /** 좁은 화면에서 프로그램 화면 시트가 열려 있는지 */
  sheet: boolean;
  /** 지금 카드를 빼는 중(위로 날아가는 중) */
  leaving: boolean;
  /** 더 받기를 눌렀는데 고를 카드가 없었는지(끝 화면이 "오늘 더 고를 활동이 없어요"가 된다) */
  exhausted: boolean;
  /**
   * 이번에 찜 말고 본 것으로 세는 반응을 남긴 시리즈(program.id). 찜을 취소했을 때 본 수에서 빼도 되는지만 가린다.
   * 이어 보기는 서버 항목의 seen(받아 둔 묶음에 바로 고쳐 둔다)을 따른다
   */
  reacted: string[];
};

/**
 * 맞춤 대기열의 화면 안 상태. 카드 목록은 서버의 오늘 묶음(api/queue의 useQueue)이고 여기는 어디를 보고 있는지다.
 * 어디까지 봤는지는 서버 항목의 seen이라 새로 고쳐도 반응하지 않은 첫 카드부터 이어 본다
 */
export const useMatchQueue = create<QueueState>()(() => ({
  open: false,
  stage: 'intro',
  current: null,
  entered: false,
  sheet: false,
  leaving: false,
  exhausted: false,
  reacted: [],
}));

/** 반응하지 않은 첫 카드(이어 보기의 시작, 서버의 seen이 false인 첫 카드). 없으면 undefined */
export function firstUnreacted(bundle: QueueBundle) {
  return bundle.items.find((item) => !item.seen);
}

/**
 * 대기열 카드를 눌렀을 때: 반응하지 않은 첫 카드부터 연다. 남은 카드가 없으면(오늘 묶음이 비었어도) 끝 화면,
 * 오늘 아직 아무 반응도 없고 이번에 처음 들어오면 진입 화면이다
 */
export function openQueue(bundle: QueueBundle) {
  const start = firstUnreacted(bundle);
  const { entered } = useMatchQueue.getState();
  useMatchQueue.setState({
    open: true,
    sheet: false,
    leaving: false,
    exhausted: false,
    current: start?.program.id ?? null,
    stage: !start ? 'end' : !entered && bundle.seen === 0 ? 'intro' : 'cards',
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

/** 카드(시리즈 id)를 옮긴다(위아래로 넘겼을 때). null이면 끝 화면이고, 위로 되돌아가면 다시 카드다 */
export function goToCard(id: string | null) {
  useMatchQueue.setState({
    current: id,
    stage: id ? 'cards' : 'end',
    leaving: false,
  });
}

/** 받아 둔 묶음에서 그 카드의 seen을 바꾸고 본 수를 맞춘다 */
function patchSeen(
  client: QueryClient,
  match: (item: QueueItem) => boolean,
  change: (item: QueueItem) => Partial<QueueItem>,
) {
  patchQueue(client, (bundle) => {
    const item = bundle.items.find(match);
    if (!item) return bundle;
    const next = { ...item, ...change(item) };
    const items = bundle.items.map((it) => (it === item ? next : it));
    const seen = bundle.seen + Number(next.seen) - Number(item.seen);
    return {
      ...bundle,
      items,
      seen: Math.min(Math.max(seen, 0), bundle.totalCount),
    };
  });
}

/** 반응을 남긴 카드를 본 것으로 하고 본 수를 하나 올린다(이미 본 카드면 그대로) */
export function markReacted(client: QueryClient, item: QueueItem) {
  const id = item.program.id;
  const { reacted } = useMatchQueue.getState();
  if (!reacted.includes(id))
    useMatchQueue.setState({ reacted: [...reacted, id] });
  patchSeen(
    client,
    (it) => it.program.id === id,
    () => ({ seen: true }),
  );
}

/** 찜하거나 찜 취소한 것을 그린다(찜은 카드의 대표 활동, activityId). 찜은 본 것으로 세고, 지우면 이번에 다른 반응이 없는 한 본 수에서 빠진다 */
export function markBookmarked(
  client: QueryClient,
  activityId: string,
  bookmarked: boolean,
) {
  const { reacted } = useMatchQueue.getState();
  patchSeen(
    client,
    (it) => it.activity.id === activityId,
    (item) =>
      item.bookmarked === bookmarked
        ? {}
        : {
            bookmarked,
            seen: bookmarked || reacted.includes(item.program.id),
          },
  );
}

/** 받아 둔 묶음에서 그 활동(카드의 대표 활동)의 "열리면 알림"을 바꾼다(누르는 즉시 그리고, 못 하면 되돌린다) */
export function markRecruitmentAlert(
  client: QueryClient,
  id: string,
  recruitmentAlert: boolean,
) {
  patchQueue(client, (bundle) => ({
    ...bundle,
    items: bundle.items.map((it) =>
      it.activity.id === id ? { ...it, recruitmentAlert } : it,
    ),
  }));
}

/** 받아 둔 묶음에서 그 시리즈 카드의 시리즈 팔로우를 바꾼다(카드 하나가 시리즈 하나다) */
export function markProgramFollowed(
  client: QueryClient,
  programId: string,
  programFollowed: boolean,
) {
  patchQueue(client, (bundle) => ({
    ...bundle,
    items: bundle.items.map((it) =>
      it.program.id === programId ? { ...it, programFollowed } : it,
    ),
  }));
}

/**
 * 지금 카드를 묶음에서 뺀다(날아가기가 끝난 뒤). 카드 하나가 시리즈 하나라 관심 없어요 · 시리즈 숨기기는 그 시리즈가 빠진다.
 * 뺀 카드는 본 수와 전체에서 빠지고(서버가 다음에 읽을 때 거르는 것과 같다), 빈자리에 다음 카드가 올라온다. 남은 카드가 없으면 끝 화면
 */
export function removeCard(client: QueryClient, item: QueueItem) {
  let next: string | null = null;
  patchQueue(client, (bundle) => {
    const at = bundle.items.findIndex(
      (it) => it.program.id === item.program.id,
    );
    next = bundle.items.slice(at + 1)[0]?.program.id ?? null;
    const items = bundle.items.filter(
      (it) => it.program.id !== item.program.id,
    );
    return {
      ...bundle,
      items,
      totalCount: items.length,
      seen: items.filter((it) => it.seen).length,
    };
  });
  goToCard(next);
}

/**
 * 더 받은 뒤(docs/api/recommendation.md "다음 묶음"): seen이 false인 첫 카드로 간다. 다시 넣기만 한 묶음은 totalCount가 늘지 않고
 * 다시 넣은 카드가 목록 뒤로 옮겨지므로 개수로 가리지 않는다. 그런 카드가 없으면(seen == totalCount) 끝 화면에 "오늘 더 고를 활동이 없어요"
 */
export function afterRefill(bundle: QueueBundle) {
  const start = firstUnreacted(bundle);
  if (!start) return useMatchQueue.setState({ exhausted: true });
  useMatchQueue.setState({ entered: true, exhausted: false, reacted: [] });
  goToCard(start.program.id);
}
