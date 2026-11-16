'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authorizedFetch, useSession } from '@/entities/session';
import type {
  ExchangeCode,
  ExchangeCodeStatus,
  GivenCardRecord,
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
 * 찍기(POST /v1/card-exchanges): QR에서 읽은 코드로 QR을 띄운 사람의 명함을 받는다. 내 명함은 건네지지 않는다
 * (받은 명함의 페이지에서 "나도 명함 주기"로 건넨다). 내가 받은 명함이 온다. 코드는 주소가 아니라 본문으로만 보낸다
 */
export function useReceiveCard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (code: string) =>
      authorizedFetch<ReceivedCard>('/v1/card-exchanges', {
        method: 'POST',
        body: { code },
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['received-cards'] }),
  });
}

/** 받은 명함 목록(GET /v1/received-cards): 최근에 처음 만난 순. refetchInterval을 주면 그 간격으로 다시 받는다(상대가 명함을 줬는지 기다릴 때) */
export function useReceivedCards({
  enabled = true,
  refetchInterval,
}: { enabled?: boolean; refetchInterval?: number } = {}) {
  const userId = useUserId();
  return useQuery({
    refetchInterval,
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

/**
 * 명함을 받은 사람이 보는 프로필(GET /v1/profiles/{handle}에 토큰을 붙임, card-exchange.md "명함을 받은 사람이 보는 프로필"):
 * 그 사람에게서 받은(거두지 않은) 명함이 있으면 participatingActivities · pastActivities가 온다. 없으면 그 칸이 없다
 */
export function useHeldProfile(handle: string) {
  const userId = useUserId();
  return useQuery({
    queryKey: ['held-profile', handle, userId],
    queryFn: () =>
      authorizedFetch<Partial<ReceivedCard['profile']>>(
        `/v1/profiles/${encodeURIComponent(handle)}`,
      ),
    enabled: userId !== null,
  });
}

/** 건넨 명함(GET /v1/given-cards, 마지막으로 건넨 때가 최근인 순, 거둔 기록도 남는다) */
export function useGivenCards() {
  const userId = useUserId();
  return useQuery({
    queryKey: ['given-cards', userId],
    queryFn: async () =>
      (await authorizedFetch<{ items: GivenCardRecord[] }>('/v1/given-cards'))
        .items,
    enabled: userId !== null,
  });
}

const givenPath = (id: string) =>
  `/v1/given-cards/${encodeURIComponent(id)}` as const;

/**
 * 나도 명함 주기(PUT /v1/received-cards/{id}/given-card): 내가 받은 명함을 건넨 사람에게 내 명함을 건넨다.
 * cardId를 빼면 서버가 먼저 골라 둘 명함(GET /v1/cards/suggested)을 건넨다. 받은 명함이 givenCard와 함께 온다
 */
export function useGiveCard(receivedId: string) {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (cardId?: string) =>
      authorizedFetch<ReceivedCard>(`${receivedPath(receivedId)}/given-card`, {
        method: 'PUT',
        ...(cardId && { body: { cardId } }),
      }),
    onSuccess: (card) => {
      queryClient.setQueryData([...receivedKey(userId), receivedId], card);
      // 먼저 골라 둘 명함은 마지막으로 건넨 명함이라 달라진다
      return queryClient.invalidateQueries({
        queryKey: ['cards', 'suggested'],
      });
    },
  });
}

/** 건넨 명함 바꾸기(PATCH /v1/given-cards/{id} {cardId}): 그 사람에게 건넨 명함을 내 다른 명함으로. 상대에게 알리지 않는다 */
export function useChangeGivenCard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, cardId }: { id: string; cardId: string }) =>
      authorizedFetch<unknown>(givenPath(id), {
        method: 'PATCH',
        body: { cardId },
      }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['received-cards'] }),
        queryClient.invalidateQueries({ queryKey: ['given-cards'] }),
      ]),
  });
}

/** 건넨 명함 거두기(DELETE /v1/given-cards/{id}): 상대에게는 공개 프로필만 보인다. 이미 거뒀어도 204. 받은 명함의 givenCard가 null로 돌아간다 */
export function useRevokeGivenCard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      authorizedFetch<void>(givenPath(id), { method: 'DELETE' }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['received-cards'] }),
        queryClient.invalidateQueries({ queryKey: ['given-cards'] }),
      ]),
  });
}
