'use client';

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { authorizedFetch, useSession } from '@/entities/session';
import type { QueueBundle } from '../model/types';
import type { QueueSignal } from '../model/signals';

// 맞춤 대기열 API(dearby-server docs/api/recommendation.md). 모두 로그인한 회원만 부른다(비로그인은 401)

/** 오늘 묶음을 처음 만들 때와 더 받을 때의 수(서버 기본값과 같다, 1~30) */
const QUEUE_SIZE = 10;

const queueKey = (userId: string | null) => ['discover', 'queue', userId];

const useUserId = () => useSession((state) => state.user?.id ?? null);

/**
 * 오늘의 맞춤 대기열(GET /v1/discover/queue). 그날 처음 부르면 서버가 묶음을 만들어 저장하고 그 뒤로는 같은 순서를 준다.
 * 읽을 때마다 서버가 그사이 빠질 항목(관심 없어요 · 자격 안 됨 · 시리즈 숨기기, 내 활동에 담음, 모집 끝남)을 거른다.
 * 반응은 화면이 캐시를 바로 고쳐 그리고 다시 받지 않는다(넘기는 중에 카드 순서가 흔들리지 않게). 창에 돌아올 때도 다시 받지 않는다
 */
export function useQueue() {
  const userId = useUserId();
  return useQuery({
    queryKey: queueKey(userId),
    queryFn: () =>
      authorizedFetch<QueueBundle>(`/v1/discover/queue?size=${QUEUE_SIZE}`),
    enabled: userId !== null,
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });
}

/**
 * 더 받기(POST /v1/discover/queue/refill): 오늘 받은 활동을 빼고 남은 후보를 오늘 묶음 뒤에 붙인 묶음 전체를 받아 캐시를 바꾼다.
 * 남은 후보가 없으면 서버는 그대로 돌려준다(totalCount가 늘지 않음)
 */
export function useRefillQueue() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      authorizedFetch<QueueBundle>(
        `/v1/discover/queue/refill?size=${QUEUE_SIZE}`,
        { method: 'POST' },
      ),
    onSuccess: (bundle) => queryClient.setQueryData(queueKey(userId), bundle),
  });
}

/** 받아 둔 대기열을 고친다(반응을 바로 그린다). 받은 것이 없으면 그대로 */
export function patchQueue(
  client: QueryClient,
  patch: (bundle: QueueBundle) => QueueBundle,
) {
  const key = queueKey(useSession.getState().user?.id ?? null);
  client.setQueryData<QueueBundle>(key, (bundle) =>
    bundle ? patch(bundle) : bundle,
  );
}

/** 받아 둔 대기열을 버리고 다시 받는다(반응을 남기지 못했을 때 서버 값으로 되돌린다) */
export function refetchQueue(client: QueryClient) {
  void client.invalidateQueries({
    queryKey: queueKey(useSession.getState().user?.id ?? null),
  });
}

/**
 * 반응을 남긴다(POST /v1/me/recommendation-signals → 204). 같은 반응이 다시 가면 서버는 시각만 새로 한다.
 * 분야 덜 보기(LESS_FIELD)는 그 카드의 fields에서 고른 tagId가 있어야 한다
 */
export function postQueueSignal(
  kind: QueueSignal,
  activityId: string,
  tagId?: string,
) {
  return authorizedFetch<unknown>('/v1/me/recommendation-signals', {
    method: 'POST',
    body: { activityId, kind, ...(tagId && { tagId }) },
  });
}

/** 반응을 지운다(DELETE …?activityId=&kind= → 204, 없어도 204). 관심 취소는 kind=LIKE다 */
export function deleteQueueSignal(kind: QueueSignal, activityId: string) {
  const query = new URLSearchParams({ activityId, kind });
  return authorizedFetch<unknown>(`/v1/me/recommendation-signals?${query}`, {
    method: 'DELETE',
  });
}
