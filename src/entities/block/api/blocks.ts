'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authorizedFetch, useSession } from '@/entities/session';

// 회원 차단(dearby-server docs/api/block.md, V72). 상대에게 알리지 않고, 효과는 두 사람 사이에 걸린다

/** 차단한 회원. name은 닉네임(비면 핸들), blockedAt은 UTC */
export type BlockedUser = {
  handle: string;
  name: string;
  imageUrl: string | null;
  blockedAt: string;
};

const blocksKey = (userId: string | null) => ['blocks', userId] as const;
const blockPath = (handle: string) =>
  `/v1/blocks/${encodeURIComponent(handle)}` as const;

const useUserId = () =>
  useSession((state) =>
    state.status === 'signedIn' ? (state.user?.id ?? null) : null,
  );

/** 내가 차단한 사람(GET /v1/blocks/me, 최근에 차단한 순, 쪽 없음). 로그인했을 때만 부른다 */
export function useMyBlocks({ enabled = true }: { enabled?: boolean } = {}) {
  const userId = useUserId();
  return useQuery({
    queryKey: blocksKey(userId),
    queryFn: async () =>
      (await authorizedFetch<{ items: BlockedUser[] }>('/v1/blocks/me')).items,
    enabled: enabled && userId !== null,
  });
}

/**
 * 차단 · 풀기 뒤에 다시 받을 것: 내 차단 목록, 참가자 목록(서로 빠진다), 받은 명함(나를 차단한 사람의 명함은 거둔 것처럼 보인다)
 */
function useRefreshAfterBlock() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['blocks'] }),
      queryClient.invalidateQueries({ queryKey: ['contact-share'] }),
      queryClient.invalidateQueries({ queryKey: ['received-cards'] }),
      // 차단한 사이의 팀 초대는 내 초대함에서 빠지고 팀 찾기 목록에서도 빠진다(서버 team.md)
      queryClient.invalidateQueries({ queryKey: ['teams'] }),
    ]);
}

/** 차단하기(PUT /v1/blocks/{handle}). 이미 차단했어도 200 */
export function useBlockUser() {
  const refresh = useRefreshAfterBlock();
  return useMutation({
    mutationFn: (handle: string) =>
      authorizedFetch<BlockedUser>(blockPath(handle), { method: 'PUT' }),
    onSuccess: refresh,
  });
}

/** 풀기(DELETE /v1/blocks/{handle}). 차단하지 않았어도 204 */
export function useUnblockUser() {
  const refresh = useRefreshAfterBlock();
  return useMutation({
    mutationFn: (handle: string) =>
      authorizedFetch<void>(blockPath(handle), { method: 'DELETE' }),
    onSuccess: refresh,
  });
}
