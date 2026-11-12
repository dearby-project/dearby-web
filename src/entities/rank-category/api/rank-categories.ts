'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/shared/api';
import type { OrganizationRankCategories, RankCategory } from '../model/types';

// 운영자가 가끔 바꾸는 짧은 공개 목록이라 한 번 받아 오래 쓴다. 로그인한 사용자가 바뀌어도 지우지 않는다(meta.public)
const HOUR = 60 * 60 * 1000;
const PUBLIC = { public: true };

/** 직급 분류 전체 나무(GET /v1/rank-categories). 검색은 받은 나무 안에서 이름 · 별칭으로 한다(서버 검색 API 없음) */
export function useRankCategories({ enabled = true } = {}) {
  return useQuery({
    queryKey: ['rank-categories'],
    queryFn: async () =>
      (await apiFetch<{ items: RankCategory[] }>('/v1/rank-categories')).items,
    staleTime: HOUR,
    enabled,
    meta: PUBLIC,
  });
}

/**
 * 조직에서 쓸 직급(GET /v1/organizations/{id}/rank-categories). 조직을 목록에서 골랐을 때(id가 있을 때)만 부른다.
 * 미확인 조직도 같은 차례로 정해 404 없이 빈 결과(rankCategory null)를 준다
 */
export function useOrganizationRankCategories(organizationId: string | null) {
  return useQuery({
    queryKey: ['organizations', organizationId, 'rank-categories'],
    queryFn: () =>
      apiFetch<OrganizationRankCategories>(
        `/v1/organizations/${encodeURIComponent(organizationId!)}/rank-categories`,
      ),
    staleTime: HOUR,
    enabled: organizationId !== null,
    meta: PUBLIC,
  });
}
