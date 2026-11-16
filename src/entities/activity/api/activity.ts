'use client';

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
  type QueryKey,
} from '@tanstack/react-query';
import { authorizedFetch, useSession } from '@/entities/session';
import { ApiError, apiFetch } from '@/shared/api';
import { isUuid } from '@/shared/lib';
import type {
  ActivityBody,
  ActivityListPage,
  ActivityRecord,
  RecruitmentStatus,
} from '../model/activity';

// 활동 조회는 공개라 토큰 없이 부른다(서버는 잘못된 Bearer를 붙이면 조회도 401이다)

/** 목록 한 쪽의 크기. 서버 기본값과 같다 */
const PAGE_SIZE = 20;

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

/** 발견이 한 번에 받는 수. 서버가 받는 최대(1~100)다 */
const DISCOVER_SIZE = 100;

/**
 * 발견의 목록(GET /v1/activities?recruitmentStatus=, 첫 쪽 100개). 발견은 받은 활동을 프로그램마다 한 줄로 묶고(lib/discover.ts)
 * 분야 · 조직 · 이름 찾기를 받은 것 안에서 한다. 서버에 발견 전용 목록이 생기면 바꾼다(docs/flows/discover.md "서버에 없는 것").
 * 활동 키라 로그인한 사용자가 바뀌어도 지우지 않는다
 */
export function useDiscoverActivities(status: 'OPEN' | 'UPCOMING') {
  return useQuery({
    queryKey: [...listKey(status), 'discover'],
    queryFn: async () =>
      (
        await apiFetch<ActivityListPage>(
          `/v1/activities?recruitmentStatus=${status}&page=0&size=${DISCOVER_SIZE}`,
        )
      ).items,
  });
}

/** 프로그램 화면의 활동 한 쪽 크기. 서버가 받는 최대(1~100)다 */
const PROGRAM_PAGE_SIZE = 100;

/**
 * 한 프로그램의 활동(GET /v1/activities?programId=, 모집 상태를 빼면 서버가 모집 중, 모집 예정, 지난 활동을 차례로 이어 준다).
 * 100개를 넘으면 다음 쪽이 이어 붙는다. 활동 키라 로그인한 사용자가 바뀌어도 지우지 않는다
 */
export function useProgramActivities(programId: string) {
  return useInfiniteQuery({
    queryKey: ['activities', 'program', programId],
    queryFn: ({ pageParam }) =>
      apiFetch<ActivityListPage>(
        `/v1/activities?programId=${encodeURIComponent(programId)}&page=${pageParam}&size=${PROGRAM_PAGE_SIZE}`,
      ),
    initialPageParam: 0,
    getNextPageParam: (last, _pages, page) =>
      last.items.length < PROGRAM_PAGE_SIZE ? undefined : page + 1,
  });
}

const fetchActivity = (id: string) =>
  apiFetch<ActivityRecord>(`/v1/activities/${encodeURIComponent(id)}`);

/**
 * 활동 한 건(GET /v1/activities/{id}). UUID가 아니면 서버는 400이라 묻지 않고 없는 활동으로 본다(맞춤 대기열의 예시 활동 id 등).
 * 없는 활동은 404다
 */
export function useActivity(id: string, { enabled = true } = {}) {
  return useQuery({
    queryKey: activityKey(id),
    enabled,
    queryFn: () =>
      isUuid(id)
        ? fetchActivity(id)
        : Promise.reject(new ApiError(404, '활동을 찾을 수 없어요')),
  });
}

/** 행을 누르는 순간 상세를 미리 받는다(화면이 바뀌는 사이에 요청이 먼저 간다) */
export function prefetchActivity(client: QueryClient, id: string) {
  if (!isUuid(id)) return;
  void client.prefetchQuery({
    queryKey: activityKey(id),
    queryFn: () => fetchActivity(id),
  });
}

/** 없는 활동인지(404, 또는 UUID가 아닌 id) */
export const isActivityMissing = (error: unknown) =>
  error instanceof ApiError && (error.status === 404 || error.status === 400);

/**
 * 활동(회차) 만들기(POST /v1/activities, 그 프로그램에서 activity.create). 만든 사람은 그 활동의 개설자가 된다.
 * 만들면 그 프로그램의 활동 목록을 다시 받는다
 */
export function useCreateActivity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ActivityBody) =>
      authorizedFetch<ActivityRecord>('/v1/activities', {
        method: 'POST',
        body,
      }),
    onSuccess: (activity) => {
      queryClient.setQueryData(activityKey(activity.id), activity);
      return queryClient.invalidateQueries({
        queryKey: ['activities', 'program', activity.programId],
      });
    },
  });
}

const activityPath = (id: string) =>
  `/v1/activities/${encodeURIComponent(id)}` as const;

/** 이 활동에서 내 권한(GET /v1/activities/{id}/my-permissions, docs/api/role.md "내 권한"). 로그인했을 때만 부른다 */
export function useActivityPermissions(id: string) {
  const userId = useSession((state) => state.user?.id ?? null);
  return useQuery({
    queryKey: ['activity', id, 'permissions', userId],
    queryFn: () =>
      authorizedFetch<{ permissions: string[]; founder: boolean }>(
        `${activityPath(id)}/my-permissions`,
      ),
    enabled: userId !== null && isUuid(id),
  });
}

/** 모집 닫기(PUT) · 다시 열기(DELETE) /v1/activities/{id}/closed(activity.edit). 응답 활동을 그대로 캐시에 넣는다 */
export function useCloseActivity(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (close: boolean) =>
      authorizedFetch<ActivityRecord>(`${activityPath(id)}/closed`, {
        method: close ? 'PUT' : 'DELETE',
      }),
    onSuccess: (activity) => {
      queryClient.setQueryData(activityKey(id), activity);
      return queryClient.invalidateQueries({
        queryKey: ['activities', 'program', activity.programId],
      });
    },
  });
}
