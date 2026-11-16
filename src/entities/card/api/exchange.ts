'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authorizedFetch, useSession } from '@/entities/session';
import type {
  ExchangeCode,
  ExchangeCodeStatus,
  ReceivedCard,
  ReceivedCardSummary,
} from '../model/types';

// 명함 건네기(docs/api/card-exchange.md). 교환 코드는 캐시에 넣지 않는다: 화면의 상태로만 들고 있다가 버린다

const useUserId = () => useSession((state) => state.user?.id ?? null);
const receivedKey = (userId: string | null) => ['received-cards', userId];
const receivedPath = (id: string) =>
  `/v1/received-cards/${encodeURIComponent(id)}` as const;

/**
 * 코드 만들기(POST /v1/card-exchange-codes). 새 코드를 만들면 앞서 만든 안 쓴 코드는 그 자리에서 못 쓰게 된다.
 * 10분에 60번을 넘으면 429 CARD_EXCHANGE_RATE_LIMITED
 */
export const createExchangeCode = (body: {
  cardId: string;
  activityId: string | null;
}) =>
  authorizedFetch<ExchangeCode>('/v1/card-exchange-codes', {
    method: 'POST',
    body,
  });

/** 내가 가장 최근에 만든 코드의 상태(GET /v1/card-exchange-codes/current) */
export const getExchangeCodeStatus = () =>
  authorizedFetch<ExchangeCodeStatus>('/v1/card-exchange-codes/current');

/** 코드 끄기(DELETE /v1/card-exchange-codes/current): QR 화면을 닫을 때. 끌 것이 없어도 204 */
export const revokeExchangeCode = () =>
  authorizedFetch<void>('/v1/card-exchange-codes/current', {
    method: 'DELETE',
  });

/**
 * 교환(POST /v1/card-exchanges): QR에서 읽은 코드와 내가 건넬 명함. 두 사람의 명함이 서로 건네지고 내가 받은 명함이 온다.
 * 코드는 주소가 아니라 본문으로만 보낸다
 */
export function useExchangeCards() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { code: string; cardId: string | null }) =>
      authorizedFetch<ReceivedCard>('/v1/card-exchanges', {
        method: 'POST',
        body,
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['received-cards'] }),
  });
}

/** 받은 명함 목록(GET /v1/received-cards): 최근에 처음 만난 순 */
export function useReceivedCards({ enabled = true } = {}) {
  const userId = useUserId();
  return useQuery({
    queryKey: receivedKey(userId),
    queryFn: async () =>
      (
        await authorizedFetch<{ items: ReceivedCardSummary[] }>(
          '/v1/received-cards',
        )
      ).items,
    enabled: enabled && userId !== null,
  });
}

/** 받은 명함 하나(GET /v1/received-cards/{id}). 없거나 건넨 사람이 탈퇴했으면 404 RECEIVED_CARD_NOT_FOUND */
export function useReceivedCard(id: string) {
  const userId = useUserId();
  return useQuery({
    queryKey: [...receivedKey(userId), id],
    queryFn: () => authorizedFetch<ReceivedCard>(receivedPath(id)),
    enabled: userId !== null,
  });
}

/** 받은 명함의 내 기록 고치기(PATCH /v1/received-cards/{id}): 메모(300자까지, 빈 글이면 비운다) */
export function useUpdateReceivedCard(id: string) {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { memo: string | null }) =>
      authorizedFetch<ReceivedCard>(receivedPath(id), {
        method: 'PATCH',
        body,
      }),
    onSuccess: (card) => {
      queryClient.setQueryData([...receivedKey(userId), id], card);
      return queryClient.invalidateQueries({
        queryKey: receivedKey(userId),
        exact: true,
      });
    },
  });
}

/** 받은 명함 빼기(DELETE /v1/received-cards/{id}): 기록과 메모가 함께 사라지고 되살릴 수 없다 */
export function useRemoveReceivedCard(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      authorizedFetch<void>(receivedPath(id), { method: 'DELETE' }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['received-cards'] }),
  });
}

/** 건넨 명함 거두기(DELETE /v1/given-cards/{id}): 상대에게는 공개 프로필만 보인다. 이미 거뒀어도 204 */
export function useRevokeGivenCard() {
  return useMutation({
    mutationFn: (id: string) =>
      authorizedFetch<void>(
        `/v1/given-cards/${encodeURIComponent(id)}` as const,
        { method: 'DELETE' },
      ),
  });
}
