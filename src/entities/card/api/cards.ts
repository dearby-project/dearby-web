'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authorizedFetch, useSession } from '@/entities/session';
import type { Card, CardBody } from '../model/types';

// 내 명함(docs/api/card.md). 로그인한 사용자마다 따로 둔다. 프로필이 없으면 모든 경로가 404 PROFILE_NOT_FOUND다

const useUserId = () => useSession((state) => state.user?.id ?? null);
const cardsKey = (userId: string | null) => ['cards', 'me', userId];
const cardPath = (id: string) => `/v1/cards/${encodeURIComponent(id)}` as const;

/** 내 명함 목록(GET /v1/cards/me): 기본 명함이 맨 앞, 나머지는 만든 순서. 서버가 처음 읽을 때 빈 기본 명함을 만들어 늘 한 장 이상이다 */
export function useMyCards({ enabled = true } = {}) {
  const userId = useUserId();
  return useQuery({
    queryKey: cardsKey(userId),
    queryFn: async () =>
      (await authorizedFetch<{ items: Card[] }>('/v1/cards/me')).items,
    enabled: enabled && userId !== null,
  });
}

/**
 * 건넬 때 먼저 골라 둘 명함(GET /v1/cards/suggested?activityId=): 그 활동에서 마지막으로 건넨 명함, 없으면 어디서든 마지막으로 건넨 명함, 없으면 기본 명함.
 * 건넬 때마다 달라질 수 있어 화면을 열 때마다 다시 받는다
 */
export function useSuggestedCard(
  activityId: string | null,
  { enabled = true } = {},
) {
  const userId = useUserId();
  return useQuery({
    queryKey: ['cards', 'suggested', activityId, userId],
    queryFn: () =>
      authorizedFetch<Card>(
        activityId
          ? `/v1/cards/suggested?activityId=${encodeURIComponent(activityId)}`
          : '/v1/cards/suggested',
      ),
    enabled: enabled && userId !== null,
    refetchOnMount: 'always',
  });
}

/** 만들기(POST /v1/cards). 다섯 장이면 409 CARD_LIMIT_REACHED */
export function useCreateCard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CardBody & { name: string }) =>
      authorizedFetch<Card>('/v1/cards', { method: 'POST', body }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cards'] }),
  });
}

/**
 * 고치기(PATCH /v1/cards/{id}): 보낸 칸만 바뀌고 items는 통째로 바뀐다. 같은 scope라 이어 누른 고치기를 차례대로 보낸다.
 * 기본 명함을 바꾸면 다른 명함의 default도 달라져 목록을 다시 받는다
 */
export function useUpdateCard(id: string) {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    scope: { id: 'cards-me' },
    mutationFn: (body: CardBody) =>
      authorizedFetch<Card>(cardPath(id), { method: 'PATCH', body }),
    // 응답의 명함을 목록에 바로 넣는다(다시 받기 전에도 화면이 고친 값을 그린다)
    onSuccess: (card) =>
      queryClient.setQueryData<Card[]>(cardsKey(userId), (cards) =>
        cards?.map((item) => (item.id === card.id ? card : item)),
      ),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['cards'] }),
  });
}

/**
 * 지우기(DELETE /v1/cards/{id}). 건넨 기록이 있으면 409 CARD_IN_USE라 revoke로 받은 사람들에게서 거둔 뒤 지운다.
 * 기본 명함은 지울 수 없다(409 DEFAULT_CARD_REQUIRED)
 */
export function useDeleteCard(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ revoke }: { revoke: boolean }) =>
      authorizedFetch<void>(
        `${cardPath(id)}${revoke ? '?revoke=true' : ''}` as `/v1/${string}`,
        { method: 'DELETE' },
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cards'] }),
  });
}
