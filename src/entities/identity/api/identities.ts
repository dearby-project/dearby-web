'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authorizedFetch, useSession } from '@/entities/session';
import type { Identity, IdentityProvider } from '../model/types';

// 연결된 로그인은 로그인한 사용자마다 따로 둔다(다른 계정으로 다시 로그인하면 새로 불러온다)
const useUserId = () => useSession((state) => state.user?.id ?? null);
const identitiesKey = (userId: string | null) => ['identities', 'me', userId];

/** 연결된 로그인(GET /v1/identities/me) */
export function useMyIdentities() {
  const userId = useUserId();
  return useQuery({
    queryKey: identitiesKey(userId),
    queryFn: async () =>
      (await authorizedFetch<{ items: Identity[] }>('/v1/identities/me')).items,
    enabled: userId !== null,
  });
}

/**
 * 애플·구글 연결(POST /v1/identities/{apple|google}, 로그인과 같은 본문). 디스코드는 디스코드 화면을 다녀오는 흐름이라
 * 프로필 수정의 연결(features/edit-profile)과 같은 길로 한다
 */
export function useLinkIdentity() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      provider,
      credential,
    }: {
      provider: 'apple' | 'google';
      credential: object;
    }) =>
      authorizedFetch<void>(`/v1/identities/${provider}`, {
        method: 'POST',
        body: credential,
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: identitiesKey(userId) }),
  });
}

/**
 * 해제(DELETE /v1/identities/{provider}). 하나뿐이면 409 LAST_SIGN_IN_METHOD, 이미 없으면 404다.
 * 디스코드를 해제하면 프로필 연락처의 디스코드도 사라지므로 내 프로필도 다시 불러온다
 */
export function useUnlinkIdentity() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (provider: IdentityProvider) =>
      authorizedFetch<void>(`/v1/identities/${provider}`, {
        method: 'DELETE',
      }),
    onSettled: (_, __, provider) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: identitiesKey(userId) }),
        provider === 'discord' &&
          queryClient.invalidateQueries({ queryKey: ['profile', 'me'] }),
      ]),
  });
}
