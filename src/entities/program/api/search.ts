'use client';

import { useQuery } from '@tanstack/react-query';
import { ApiError, apiFetch } from '@/shared/api';
import type { Program } from '../model/types';

// 발견의 분야와 프로그램 이름 검색(dearby-server docs/api/discover.md). 공개 데이터라 로그인한 사용자가 바뀌어도 지우지 않는다
const PUBLIC = { public: true };

/** 분야(태그)와 그 분야의 프로그램 수 */
export type Field = { id: string; name: string; programCount: number };

/**
 * 발견의 분야 칩(GET /v1/fields?recruiting=true): 모집 중이거나 모집 예정인 활동이 있는 공개 프로그램이 붙은 태그만,
 * 프로그램이 많은 순(서버가 정한다). recruiting을 모르는 서버는 모든 태그를 준다
 */
export function useRecruitingFields() {
  return useQuery({
    queryKey: ['fields', 'recruiting'],
    queryFn: async () =>
      (await apiFetch<{ items: Field[] }>('/v1/fields?recruiting=true')).items,
    meta: PUBLIC,
  });
}

/**
 * 이름으로 프로그램(계약의 시리즈) 찾기(GET /v1/programs?q=): 공개 프로그램 가운데 이름에 그 글자가 든 것, 이름 순의 첫 쪽.
 * q가 비면 부르지 않는다. 공개 검색이 아직 배포되지 않은 서버는 q를 운영자용 조건으로 보아 401 · 403을 주므로 그때는 빈 목록으로 본다
 */
export function useProgramSearch(query: string) {
  const q = query.trim();
  return useQuery({
    queryKey: ['programs', 'search', q],
    queryFn: async () => {
      try {
        return (
          await apiFetch<{ items: Program[] }>(
            `/v1/programs?q=${encodeURIComponent(q)}&page=0&size=20`,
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
    meta: PUBLIC,
  });
}
