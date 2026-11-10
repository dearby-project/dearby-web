'use client';

import {
  useInfiniteQuery,
  useQuery,
  type QueryClient,
  type QueryKey,
} from '@tanstack/react-query';
import { ApiError, apiFetch } from '@/shared/api';
import type {
  ActivityListPage,
  ActivityRecord,
  RecruitmentStatus,
} from '../model/activity';

// 활동 조회는 공개라 토큰 없이 부른다(서버는 잘못된 Bearer를 붙이면 조회도 401이다)

/** 목록 한 쪽의 크기. 서버 기본값과 같다 */
const PAGE_SIZE = 20;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const listKey = (status: RecruitmentStatus) => ['activities', status];
const activityKey = (id: string) => ['activity', id];

/** 로그인한 사용자가 바뀌어도 지우지 않는 공개 데이터인지(앱 공급자의 캐시 비우기가 건너뛴다) */
export const isPublicActivityQuery = (key: QueryKey) =>
  key[0] === 'activities' || key[0] === 'activity';

/**
 * 모집 상태별 목록(GET /v1/activities?recruitmentStatus=). OPEN은 마감이 가까운 순, UPCOMING은 시작이 가까운 순으로 서버가 정렬해 주고
 * 같은 날짜 안에서는 같은 프로그램끼리 붙인다. 쪽을 넘기는 사이 분이 바뀌면 활동이 다른 묶음으로 옮겨 겹치거나 빠질 수 있다(서버 계약).
 */
export function useActivityList(status: 'OPEN' | 'UPCOMING') {
  return useInfiniteQuery({
    queryKey: listKey(status),
    queryFn: ({ pageParam }) =>
      apiFetch<ActivityListPage>(
        `/v1/activities?recruitmentStatus=${status}&page=${pageParam}&size=${PAGE_SIZE}`,
      ),
    initialPageParam: 0,
    // 꽉 찬 쪽 뒤에만 다음 쪽이 있다(쪽 사이 이동으로 totalCount가 어긋나도 따라가지 않는다)
    getNextPageParam: (last, _pages, page) =>
      last.items.length < PAGE_SIZE ? undefined : page + 1,
  });
}

/** 쪽을 합친 항목. 쪽을 넘기는 사이 겹친 활동은 먼저 받은 것만 남긴다 */
export function flattenActivities(
  data: { pages: ActivityListPage[] } | undefined,
) {
  const seen = new Set<string>();
  return (data?.pages ?? [])
    .flatMap((page) => page.items)
    .filter((item) => !seen.has(item.id) && seen.add(item.id));
}

const fetchActivity = (id: string) =>
  apiFetch<ActivityRecord>(`/v1/activities/${encodeURIComponent(id)}`);

/**
 * 활동 한 건(GET /v1/activities/{id}). UUID가 아니면 서버는 400이라 묻지 않고 없는 활동으로 본다(맞춤 대기열의 예시 활동 id 등).
 * 없는 활동은 404다
 */
export function useActivity(id: string) {
  return useQuery({
    queryKey: activityKey(id),
    queryFn: () =>
      UUID.test(id)
        ? fetchActivity(id)
        : Promise.reject(new ApiError(404, '활동을 찾을 수 없어요')),
  });
}

/** 행을 누르는 순간 상세를 미리 받는다(화면이 바뀌는 사이에 요청이 먼저 간다) */
export function prefetchActivity(client: QueryClient, id: string) {
  if (!UUID.test(id)) return;
  void client.prefetchQuery({
    queryKey: activityKey(id),
    queryFn: () => fetchActivity(id),
  });
}

/** 없는 활동인지(404, 또는 UUID가 아닌 id) */
export const isActivityMissing = (error: unknown) =>
  error instanceof ApiError && (error.status === 404 || error.status === 400);
