'use client';

import { useEffect } from 'react';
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
  ActivityInput,
  ActivityListPage,
  ActivityRecord,
  DiscoverPage,
  RelatingActivity,
  TrackSettingsBody,
} from '../model/activity';
import type { ActivityTimeline } from '../model/timeline';

// 활동 조회는 공개라 토큰 없이 부른다(서버는 잘못된 Bearer를 붙이면 조회도 401이다)

/** 목록 한 쪽의 크기. 서버 기본값과 같다 */
const PAGE_SIZE = 20;

const activityKey = (id: string) => ['activity', id];

/** 로그인한 사용자가 바뀌어도 지우지 않는 공개 데이터인지(앱 공급자의 캐시 비우기가 건너뛴다) */
export const isPublicActivityQuery = (key: QueryKey) =>
  key[0] === 'activities' || key[0] === 'activity';

/** 쪽을 합친 항목. 쪽을 넘기는 사이 겹친 활동은 먼저 받은 것만 남긴다 */
export function flattenActivities(
  data: { pages: ActivityListPage[] } | undefined,
) {
  const seen = new Set<string>();
  return (data?.pages ?? [])
    .flatMap((page) => page.items)
    .filter((item) => !seen.has(item.id) && seen.add(item.id));
}

/** 없는 주소인지(발견 API가 아직 배포되지 않은 서버). 이때는 오류가 아니라 빈 목록으로 본다 */
const isNotDeployed = (error: unknown) =>
  error instanceof ApiError && error.status === 404;

const useUserId = () => useSession((state) => state.user?.id ?? null);

/**
 * 발견 목록(GET /v1/discover/activities, docs/api/discover.md): 공개 프로그램마다 한 줄이고 줄에는 대표 회차가 실린다
 * (모집 중인 회차 가운데 마감이 가장 가까운 것, 없으면 모집 예정인 회차 가운데 시작이 가장 가까운 것).
 * status를 빼면 모집 중인 줄, 모집 예정인 줄, 이어서 지난 시리즈(recruitmentStatus CLOSED, 가장 최근 기수가 대표 회차)가 온다(2026-11-24 계약 "지난 시리즈도 보입니다").
 * 모집 중 · 예정만 보여야 하는 곳(조직 주변 활동)은 openOnly로 지난 시리즈를 걸러 받는다: 걸러 줄이 모자라면 size를 채울 때까지 다음 쪽을 이어 받는다.
 * fieldId는 분야(태그 id). 쪽은 커서로 넘긴다.
 * 로그인했으면 토큰을 붙여 줄마다 내가 "열리면 알림"을 걸었는지(recruitmentAlert)를 함께 받는다. 그래서 사용자마다 따로 둔다
 */
export function useDiscoverList({
  status,
  openOnly = false,
  fieldId,
  near,
  nearOrganizationId,
  radiusKm,
  region,
  online,
  size = PAGE_SIZE,
  enabled = true,
}: {
  status?: 'OPEN' | 'UPCOMING' | 'CLOSED';
  /** 지난 시리즈(모집 마감 줄)를 걸러 낸다. status를 OPEN · UPCOMING으로 주면 서버가 거르므로 필요 없다 */
  openOnly?: boolean;
  fieldId?: string | null;
  /** 내 주변: "위도,경도"(소수 셋째 자리로 줄인 값). 줄 순서는 가까운 순(sort=distance)이고 줄마다 distanceKm이 온다 */
  near?: string | null;
  /** 그 조직 주변(조직의 좌표 기준). 좌표를 모르는 조직이면 400 ORGANIZATION_LOCATION_UNKNOWN이라 빈 목록으로 본다 */
  nearOrganizationId?: string | null;
  radiusKm?: number;
  /** 시 · 도("서울") 또는 시 · 도 + 시 · 군 · 구("서울 관악구") */
  region?: string | null;
  online?: boolean;
  size?: number;
  enabled?: boolean;
}) {
  const userId = useUserId();
  const query = useInfiniteQuery({
    queryKey: [
      'discover',
      'activities',
      status ?? null,
      openOnly,
      fieldId ?? null,
      near ?? null,
      nearOrganizationId ?? null,
      radiusKm ?? null,
      region ?? null,
      online ?? null,
      size,
      userId,
    ],
    queryFn: async ({ pageParam }): Promise<DiscoverPage> => {
      const query = new URLSearchParams({ size: String(size) });
      if (status) query.set('recruitmentStatus', status);
      if (fieldId) query.set('fieldId', fieldId);
      if (near) query.set('near', near);
      if (nearOrganizationId)
        query.set('nearOrganizationId', nearOrganizationId);
      if ((near || nearOrganizationId) && radiusKm)
        query.set('radiusKm', String(radiusKm));
      if (near || nearOrganizationId) query.set('sort', 'distance');
      if (region) query.set('region', region);
      if (online) query.set('online', 'true');
      if (pageParam) query.set('cursor', pageParam);
      const path = `/v1/discover/activities?${query}` as const;
      try {
        return await (userId
          ? authorizedFetch<DiscoverPage>(path)
          : apiFetch<DiscoverPage>(path));
      } catch (error) {
        if (
          isNotDeployed(error) ||
          (error instanceof ApiError &&
            error.code === 'ORGANIZATION_LOCATION_UNKNOWN')
        )
          return { items: [], nextCursor: null, totalCount: 0 };
        throw error;
      }
    },
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    select: (data) =>
      openOnly
        ? {
            ...data,
            pages: data.pages.map((page) => ({
              ...page,
              items: page.items.filter(
                (item) => item.recruitmentStatus !== 'CLOSED',
              ),
            })),
          }
        : data,
    enabled,
  });
  const { data, hasNextPage, isFetching, isFetchNextPageError, fetchNextPage } =
    query;
  // 지난 시리즈를 걸러 낸 줄이 쪽 크기에 못 미치면 다음 쪽을 이어 받는다(쪽이 지난 시리즈로만 찰 수 있다)
  const kept = openOnly ? flattenDiscover(data).length : size;
  useEffect(() => {
    if (
      openOnly &&
      hasNextPage &&
      !isFetching &&
      !isFetchNextPageError &&
      kept < size
    )
      void fetchNextPage();
  }, [
    openOnly,
    hasNextPage,
    isFetching,
    isFetchNextPageError,
    kept,
    size,
    fetchNextPage,
  ]);
  return query;
}

/** 쪽을 합친 줄. 쪽을 넘기는 사이 자리가 바뀌어 겹친 줄은 먼저 받은 것만 남긴다 */
export function flattenDiscover(data: { pages: DiscoverPage[] } | undefined) {
  const seen = new Set<string>();
  return (data?.pages ?? [])
    .flatMap((page) => page.items)
    .filter((item) => !seen.has(item.id) && seen.add(item.id));
}

/**
 * 이름으로 활동 찾기(GET /v1/activities?q=): 공개 프로그램의 활동 가운데 이름에 그 글자가 든 것, 모집 중 → 모집 예정 → 지난 활동 순의 첫 쪽.
 * includeEnded는 끝난 활동 · 지난 기수까지 찾는다(지난 3년 한도를 풀고 q를 프로그램 이름에서도 찾는다, 지난 활동 추가). q가 비면 부르지 않는다. 공개 검색이 아직 배포되지 않은 서버는 q를 운영자용 조건으로 보아 401 · 403을 주므로 그때는 빈 목록으로 본다
 */
export function useActivitySearch(
  query: string,
  { includeEnded = false } = {},
) {
  const q = query.trim();
  return useQuery({
    queryKey: ['activities', 'search', q, includeEnded],
    queryFn: async () => {
      try {
        return (
          await apiFetch<ActivityListPage>(
            `/v1/activities?q=${encodeURIComponent(q)}${includeEnded ? '&includeEnded=true' : ''}&page=0&size=${PAGE_SIZE}`,
          )
        ).items;
      } catch (error) {
        if (
          error instanceof ApiError &&
          (error.status === 401 || error.status === 403)
        )
          return [];
        throw error;
      }
    },
    enabled: q !== '',
  });
}

/**
 * 활동의 타임라인(GET /v1/activities/{id}/timeline?trackIds=): 활동 상세의 선발 과정 카드와 일정 카드의 재료를 고른 구분 조합으로 계산해 준다.
 * trackIds를 빼면(undefined) 내 참가 기록의 구분으로 계산한다(담지 않았거나 로그인하지 않았으면 아무것도 고르지 않은 것).
 * 로그인했으면 토큰을 붙여 내 구분과 진행 상태를 함께 받는다(그래서 사용자마다 따로 둔다).
 * 타임라인이 아직 배포되지 않은 서버(404)에서는 null이다: 화면이 지금의 일정 묶음으로 되돌아간다
 */
export function useActivityTimeline(
  activityId: string,
  trackIds: string[] | undefined,
  { enabled = true } = {},
) {
  const userId = useUserId();
  return useQuery({
    queryKey: [
      'activity',
      activityId,
      'timeline',
      trackIds?.join(',') ?? null,
      userId,
    ],
    queryFn: async (): Promise<ActivityTimeline | null> => {
      const query =
        trackIds === undefined
          ? ''
          : `?trackIds=${trackIds.map(encodeURIComponent).join(',')}`;
      const path =
        `/v1/activities/${encodeURIComponent(activityId)}/timeline${query}` as const;
      try {
        return await (userId
          ? authorizedFetch<ActivityTimeline>(path)
          : apiFetch<ActivityTimeline>(path));
      } catch (error) {
        if (isNotDeployed(error)) return null;
        throw error;
      }
    },
    enabled: enabled && isUuid(activityId),
  });
}

const alertPath = (activityId: string) =>
  `/v1/recruitment-alerts/${encodeURIComponent(activityId)}` as const;
const alertKey = (activityId: string, userId: string | null) => [
  'recruitment-alert',
  activityId,
  userId,
];

/**
 * 내가 이 활동에 "열리면 알림"을 걸었는지(GET /v1/recruitment-alerts/{activityId}). 활동 화면이 쓴다(목록은 줄의 recruitmentAlert).
 * 로그인했을 때만 부르고, 아직 배포되지 않은 서버(404)에서는 걸지 않은 것으로 본다
 */
export function useRecruitmentAlert(
  activityId: string,
  { enabled = true } = {},
) {
  const userId = useUserId();
  return useQuery({
    queryKey: alertKey(activityId, userId),
    queryFn: async () => {
      try {
        return (
          await authorizedFetch<{ alerted: boolean }>(alertPath(activityId))
        ).alerted;
      } catch (error) {
        if (isNotDeployed(error)) return false;
        throw error;
      }
    },
    enabled: enabled && userId !== null && isUuid(activityId),
  });
}

/**
 * "열리면 알림" 걸기(PUT) · 풀기(DELETE) /v1/recruitment-alerts/{activityId}. 모집 예정인 활동에만 걸린다(아니면 409 RECRUITMENT_NOT_UPCOMING).
 * 되면 그 활동의 값을 넣고 발견 목록(줄의 recruitmentAlert)을 다시 받는다
 */
export function useSetRecruitmentAlert(activityId: string) {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (alerted: boolean) =>
      authorizedFetch<unknown>(alertPath(activityId), {
        method: alerted ? 'PUT' : 'DELETE',
      }),
    onSuccess: (_data, alerted) => {
      queryClient.setQueryData(alertKey(activityId, userId), alerted);
      return queryClient.invalidateQueries({
        queryKey: ['discover', 'activities'],
      });
    },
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

/**
 * 고칠 활동(GET /v1/activities/{id}, 호스트의 토큰으로): 숨긴 프로그램의 활동도 열리고, 다른 트랙의 일정 가리기가 호스트에게는 걸리지 않아
 * 모든 일정그룹이 온다. 고치기 화면이 받은 값을 통째로 되돌려 보내므로 열 때마다 새로 받는다
 */
export function useManagedActivity(id: string) {
  const userId = useUserId();
  return useQuery({
    queryKey: ['activity', id, 'managed', userId],
    queryFn: () => authorizedFetch<ActivityRecord>(activityPath(id)),
    enabled: userId !== null && isUuid(id),
    staleTime: 0,
    refetchOnWindowFocus: false,
  });
}

/**
 * 활동 고치기(PUT /v1/activities/{id}, activity.edit, 전체 바꾸기). 응답 활동을 캐시에 넣고 그 활동 아래 키(타임라인 · 쉬는 날 ·
 * 시간표)와 프로그램의 활동 목록을 다시 받는다
 */
export function useUpdateActivity(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ActivityInput) =>
      authorizedFetch<ActivityRecord>(activityPath(id), {
        method: 'PUT',
        body,
      }),
    onSuccess: async (activity) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: activityKey(id) }),
        queryClient.invalidateQueries({ queryKey: ['timetable', id] }),
        queryClient.invalidateQueries({
          queryKey: ['activities', 'program', activity.programId],
        }),
      ]);
      queryClient.setQueryData(activityKey(id), activity);
    },
  });
}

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

/** 이 활동(과 이 활동의 시리즈)을 관련 활동으로 고른 활동들(GET /v1/activities/{id}/related-activities). 없는 서버면 빈 목록 */
export function useRelatingActivities(activityId: string) {
  return useQuery({
    queryKey: [...activityKey(activityId), 'related-activities'],
    queryFn: async () => {
      try {
        return (
          await apiFetch<{ items: RelatingActivity[] }>(
            `${activityPath(activityId)}/related-activities`,
          )
        ).items;
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return [];
        throw error;
      }
    },
  });
}

/**
 * 관련 활동 고르기 · 바꾸기(PUT …/related {activityId} 또는 {programId}) · 끊기(DELETE, target이 null). activity.edit.
 * 끝나면 활동(related가 실린다)을 다시 받는다
 */
export function useSetRelated(activityId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (
      target: { activityId: string } | { programId: string } | null,
    ) =>
      authorizedFetch<unknown>(`${activityPath(activityId)}/related`, {
        method: target ? 'PUT' : 'DELETE',
        ...(target && { body: target }),
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: activityKey(activityId) }),
  });
}

/**
 * 트랙 설정 바꾸기(PUT /v1/activities/{id}/track-settings, activity.edit, 서버 #272): 구분마다 다른 트랙의 일정 가리기,
 * "지원할 때 고름" 구분의 항목마다 정원. 통째로 바꾸기라 모든 묶음을 보낸다. 응답은 활동 한 건이라 캐시를 바로 바꾼다
 */
export function useUpdateTrackSettings(activityId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: TrackSettingsBody) =>
      authorizedFetch<ActivityRecord>(
        `${activityPath(activityId)}/track-settings`,
        { method: 'PUT', body },
      ),
    // 가리기는 호스트에게 걸리지 않아 이 화면의 시간표 · 타임라인은 그대로다
    onSuccess: (activity) =>
      queryClient.setQueryData(activityKey(activityId), activity),
  });
}
