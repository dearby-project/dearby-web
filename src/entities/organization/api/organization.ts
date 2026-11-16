'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { ApiError, apiFetch } from '@/shared/api';
import type {
  DiscoverOrganizationsPage,
  OrganizationChildrenPage,
  OrganizationProgramsPage,
  OrganizationSearchPage,
} from '../model/types';

const PAGE_SIZE = 20;

// 공개 데이터라 로그인한 사용자가 바뀌어도 지우지 않는다(앱 공급자의 캐시 비우기가 meta.public을 건너뛴다)
const PUBLIC = { public: true };

/** 꽉 찬 쪽 뒤에만 다음 쪽이 있다(totalCount가 쪽 사이에 어긋나도 따라가지 않는다) */
const nextPage = (last: { items: unknown[] }, _pages: unknown, page: number) =>
  last.items.length < PAGE_SIZE ? undefined : page + 1;

/** 조직의 프로그램(최근 활동 순은 서버가 정한다). 첫 쪽의 totalCount · activityCounts가 개수 줄이다 */
export function useOrganizationPrograms(id: string) {
  return useInfiniteQuery({
    queryKey: ['organizations', id, 'programs'],
    queryFn: ({ pageParam }) =>
      apiFetch<OrganizationProgramsPage>(
        `/v1/organizations/${encodeURIComponent(id)}/programs?page=${pageParam}&size=${PAGE_SIZE}`,
      ),
    initialPageParam: 0,
    getNextPageParam: nextPage,
    meta: PUBLIC,
  });
}

/** 바로 아래 하위 조직 */
export function useOrganizationChildren(id: string) {
  return useInfiniteQuery({
    queryKey: ['organizations', id, 'children'],
    queryFn: ({ pageParam }) =>
      apiFetch<OrganizationChildrenPage>(
        `/v1/organizations/${encodeURIComponent(id)}/children?page=${pageParam}&size=${PAGE_SIZE}`,
      ),
    initialPageParam: 0,
    getNextPageParam: nextPage,
    meta: PUBLIC,
  });
}

/**
 * 이름으로 조직 찾기(GET /v1/organizations?q=). q는 앞뒤 공백을 지운 뒤 비면 부르지 않는다. 확인된 조직만 온다.
 * 같은 검색어는 캐시를 쓴다(공개 데이터)
 */
export function useOrganizationSearch(query: string) {
  const q = query.trim();
  return useInfiniteQuery({
    queryKey: ['organizations', 'search', q],
    queryFn: ({ pageParam }) =>
      apiFetch<OrganizationSearchPage>(
        `/v1/organizations?q=${encodeURIComponent(q)}&page=${pageParam}&size=${PAGE_SIZE}`,
      ),
    initialPageParam: 0,
    getNextPageParam: nextPage,
    enabled: q !== '',
    meta: PUBLIC,
  });
}

/**
 * 발견의 조직(GET /v1/discover/organizations?fieldId=): 활동이 많은 순(서버가 정한다). fieldId를 주면 그 분야의 프로그램만 센다.
 * 발견 API가 아직 배포되지 않은 서버(404)에서는 빈 목록으로 본다
 */
export function useDiscoverOrganizations(fieldId: string | null) {
  return useInfiniteQuery({
    queryKey: ['organizations', 'discover', fieldId],
    queryFn: async ({ pageParam }) => {
      const field = fieldId ? `&fieldId=${encodeURIComponent(fieldId)}` : '';
      try {
        return await apiFetch<DiscoverOrganizationsPage>(
          `/v1/discover/organizations?page=${pageParam}&size=${PAGE_SIZE}${field}`,
        );
      } catch (error) {
        if (error instanceof ApiError && error.status === 404)
          return { items: [], totalCount: 0 };
        throw error;
      }
    },
    initialPageParam: 0,
    getNextPageParam: nextPage,
    meta: PUBLIC,
  });
}
