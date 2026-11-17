'use client';

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { authorizedFetch, useSession } from '@/entities/session';
import type { OrganizationSummary, Program } from '@/entities/program';
import { isUuid } from '@/shared/lib';

// 조직 · 시리즈(서버의 프로그램) 팔로우(dearby-server docs/api/follow.md, V78). 누가 팔로우했는지는 아무에게도 보이지 않고 수만 보인다

export type FollowKind = 'organization' | 'program';

/** 페이지 한 건의 팔로우 칸. following은 비로그인이면 null */
export type FollowState = { followerCount: number; following: boolean | null };

/** 내 팔로우(GET /v1/follows/me): 각각 팔로우한 최근 순, 쪽 없이 전부 */
export type MyFollows = {
  organizations: { organization: OrganizationSummary; followedAt: string }[];
  programs: { program: Program; followedAt: string }[];
};

const PAGE_PATH = {
  organization: (id: string) =>
    `/v1/organizations/${encodeURIComponent(id)}` as const,
  program: (id: string) => `/v1/programs/${encodeURIComponent(id)}` as const,
};
const FOLLOW_PATH = {
  organization: (id: string) =>
    `/v1/organization-follows/${encodeURIComponent(id)}` as const,
  program: (id: string) =>
    `/v1/program-follows/${encodeURIComponent(id)}` as const,
};

const stateKey = (kind: FollowKind, id: string, userId: string | null) =>
  ['follow', kind, id, userId] as const;
const MY_KEY = ['follows', 'me'] as const;

const useUserId = () =>
  useSession((state) =>
    state.status === 'signedIn' ? (state.user?.id ?? null) : null,
  );

/**
 * 페이지의 팔로워 수와 내가 팔로우했는지. 화면 첫 그림은 서버 컴포넌트가 토큰 없이 받은 수(initialCount, following은 모름)이고,
 * 로그인했으면 같은 주소를 토큰을 붙여 다시 받아 following을 채운다(받는 동안 `ready`가 false라 단추를 누를 수 없고, 받지 못하면 팔로우하지 않은 것으로 그린다. PUT은 이미 팔로우했어도 200이다).
 * 로그인하지 않았으면 부르지 않는다(following은 null, 누르면 로그인)
 */
export function useFollowState(
  kind: FollowKind,
  id: string,
  initialCount: number,
) {
  const status = useSession((state) => state.status);
  const userId = useUserId();
  const query = useQuery({
    queryKey: stateKey(kind, id, userId),
    queryFn: async (): Promise<FollowState> => {
      const page = await authorizedFetch<Partial<FollowState>>(
        PAGE_PATH[kind](id),
      );
      return {
        followerCount: page.followerCount ?? initialCount,
        following: page.following ?? null,
      };
    },
    enabled: userId !== null && isUuid(id),
  });
  const state: FollowState = query.data ?? {
    followerCount: initialCount,
    following: null,
  };
  return {
    ...state,
    /** 누를 수 있다: 로그인 상태를 알고, 로그인했으면 내가 팔로우했는지도 받았다 */
    ready: status === 'signedOut' || query.data !== undefined || query.isError,
    status,
  };
}

/** 팔로우 · 취소 뒤에 다시 받을 것: 내 팔로우 목록과 페이지들의 수 */
const refresh = (queryClient: QueryClient) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: MY_KEY }),
    queryClient.invalidateQueries({ queryKey: ['follow'] }),
  ]);

/**
 * 팔로우(PUT, 응답의 followerCount) · 취소(DELETE, 204). 누르는 즉시 바꾸고(수도 1 더하고 뺀다) 실패하면 되돌린다.
 * 이미 팔로우했어도 PUT은 200이고, 하지 않았어도 DELETE는 204다
 */
export function useSetFollow(kind: FollowKind, id: string) {
  const queryClient = useQueryClient();
  const userId = useUserId();
  const key = stateKey(kind, id, userId);
  return useMutation({
    mutationFn: async (follow: boolean) =>
      follow
        ? await authorizedFetch<FollowState>(FOLLOW_PATH[kind](id), {
            method: 'PUT',
          })
        : await authorizedFetch<void>(FOLLOW_PATH[kind](id), {
            method: 'DELETE',
          }),
    onMutate: async (follow) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<FollowState>(key);
      if (previous)
        queryClient.setQueryData<FollowState>(key, {
          followerCount: Math.max(
            0,
            previous.followerCount + (follow ? 1 : -1),
          ),
          following: follow,
        });
      return { previous };
    },
    onError: (_error, _follow, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSuccess: (data, follow) => {
      if (follow && data)
        queryClient.setQueryData<FollowState>(key, {
          followerCount: data.followerCount,
          following: true,
        });
    },
    onSettled: () => refresh(queryClient),
  });
}

/** 내 팔로우(GET /v1/follows/me). 로그인했을 때만 부른다 */
export function useMyFollows() {
  const userId = useUserId();
  return useQuery({
    queryKey: [...MY_KEY, userId],
    queryFn: () => authorizedFetch<MyFollows>('/v1/follows/me'),
    enabled: userId !== null,
  });
}

/** 내 팔로우 목록에서 취소(같은 DELETE). 되면 목록과 페이지의 수를 다시 받는다 */
export function useUnfollow() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ kind, id }: { kind: FollowKind; id: string }) =>
      authorizedFetch<void>(FOLLOW_PATH[kind](id), { method: 'DELETE' }),
    onSettled: () => refresh(queryClient),
  });
}
