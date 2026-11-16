'use client';

import {
  useEffect,
  useEffectEvent,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  createExchangeCode,
  getExchangeCodeStatus,
  revokeExchangeCode,
  type ExchangeCodeStatus,
} from '@/entities/card';
import { ApiError } from '@/shared/api';

// 서버의 코드는 60초 동안 쓸 수 있다. 받는 데 걸린 시간만큼 서버가 먼저 끝나므로 조금 일찍 새 코드로 바꾼다
const LIFETIME_MS = 57_000;
// 찍혔는지 묻는 간격(GET /v1/card-exchange-codes/current)
const POLL_MS = 3_000;

// 화면이 보이게 된 횟수(가려져 있으면 0). 보일 때마다 값이 달라져 앞서 받은 코드를 지난 것으로 본다
let shownCount = 1;
const subscribeVisibility = (notify: () => void) => {
  const changed = () => {
    if (document.visibilityState === 'visible') shownCount += 1;
    notify();
  };
  document.addEventListener('visibilitychange', changed);
  return () => document.removeEventListener('visibilitychange', changed);
};
const shownSnapshot = () =>
  document.visibilityState === 'visible' ? shownCount : 0;

type Issued =
  | { key: string; code: string; deadline: number }
  | { key: string; error: string };

export type ExchangeCodeView =
  | { phase: 'loading' }
  | { phase: 'ready'; code: string; deadline: number }
  | { phase: 'error'; message: string };

const failureMessage = (error: unknown) =>
  error instanceof ApiError && error.status === 429
    ? '코드를 너무 자주 만들었어요. 잠시 뒤에 새로 고쳐 주세요'
    : '새 코드를 받지 못했어요';

/**
 * 내 QR의 일회용 코드(계약 "QR 교환", docs/api/card-exchange.md "흐름"). 코드는 화면이 보이는 동안에만 만든다:
 * - 건넬 명함(cardId)이 정해지고 탭이 보이면 코드를 받는다. 명함이나 만난 곳(activityId)을 바꾸면 새 코드를 받는다(앞 코드는 서버가 못 쓰게 한다)
 * - 1분이 되기 전에 새 코드로 바꾼다. 바꾸지 못하면 error가 되고 retry로 다시 받는다
 * - 떠 있는 동안 코드 상태를 물어, 찍혔으면(USED) onUsed로 알리고 새 코드를 받는다. 지났거나 꺼졌으면 새 코드를 받는다
 * - 탭이 가려지거나 화면을 떠나면 아직 쓰지 않은 코드를 끈다
 * 코드는 이 훅의 상태로만 들고 있다(캐시 · 주소 · 기록에 남기지 않는다)
 */
export function useExchangeCode({
  cardId,
  activityId,
  onUsed,
}: {
  /** 건넬 명함. 아직 정해지지 않았으면 null(코드를 만들지 않는다) */
  cardId: string | null;
  activityId: string | null;
  onUsed: (status: ExchangeCodeStatus) => void;
}): ExchangeCodeView & { retry: () => void } {
  const shown = useSyncExternalStore(
    subscribeVisibility,
    shownSnapshot,
    () => 0,
  );
  const [turn, setTurn] = useState(0);
  const [issued, setIssued] = useState<Issued | null>(null);
  const active = cardId !== null && shown > 0;
  // 어느 명함 · 만난 곳 · 보인 때의 코드인지. 다르면 지난 코드라 그리지 않는다
  const key = `${cardId}|${activityId}|${shown}`;
  const next = () => setTurn((value) => value + 1);
  const used = useEffectEvent(onUsed);

  useEffect(() => {
    if (!active || cardId === null) return;
    let stale = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    createExchangeCode({ cardId, activityId }).then(
      ({ code }) => {
        if (stale) return;
        setIssued({ key, code, deadline: Date.now() + LIFETIME_MS });
        timer = setTimeout(next, LIFETIME_MS);
      },
      (error: unknown) => {
        if (!stale) setIssued({ key, error: failureMessage(error) });
      },
    );
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [active, cardId, activityId, key, turn]);

  // 탭이 가려지거나 화면을 떠날 때 끈다. 새 코드를 받을 때는 서버가 앞 코드를 끄므로 따로 끄지 않는다
  useEffect(() => {
    if (!active) return;
    return () => void revokeExchangeCode().catch(() => undefined);
  }, [active]);

  const code = issued && 'code' in issued && issued.key === key ? issued : null;
  const current = code?.code ?? null;
  useEffect(() => {
    if (current === null) return;
    let done = false;
    const timer = setInterval(() => {
      getExchangeCodeStatus().then(
        (status) => {
          if (done || status.status === 'ACTIVE') return;
          // 한 코드에서 한 번만 알리고 새 코드를 받는다
          done = true;
          clearInterval(timer);
          if (status.status === 'USED') used(status);
          next();
        },
        // 한 번 못 물은 것은 넘어간다. 다음 차례에 다시 묻는다
        () => undefined,
      );
    }, POLL_MS);
    return () => {
      done = true;
      clearInterval(timer);
    };
  }, [current]);

  const view: ExchangeCodeView =
    !active || !issued || issued.key !== key
      ? { phase: 'loading' }
      : 'error' in issued
        ? { phase: 'error', message: issued.error }
        : { phase: 'ready', code: issued.code, deadline: issued.deadline };
  return { ...view, retry: next };
}
