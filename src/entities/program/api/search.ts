'use client';

import { useQuery } from '@tanstack/react-query';
import { ApiError, apiFetch } from '@/shared/api';
import type { Program } from '../model/types';

// 발견의 분야와 프로그램 이름 검색(dearby-server docs/api/discover.md). 공개 데이터라 로그인한 사용자가 바뀌어도 지우지 않는다
const PUBLIC = { public: true };

/**
 * 분야(태그). programCount는 그 분야로 거른 발견 목록의 줄 수(지난 시리즈 포함),
 * recruitingProgramCount는 그 가운데 모집 중 · 예정인 시리즈 수. 옛 서버는 뒤의 것을 주지 않는다
 */
export type Field = {
  id: string;
  name: string;
  programCount: number;
  recruitingProgramCount?: number;
};

/**
 * 발견의 분야 칩(GET /v1/fields?recruiting=true): 그 분야로 거른 발견 목록이 비지 않는 태그만(지난 시리즈만 있는 분야 포함).
 * 순서는 서버가 정한다(모집 중 · 예정인 시리즈가 많은 분야가 앞, 같으면 시리즈가 많은 분야가 앞). 줄이 없는 분야(programCount 0)는 방어로 거른다
 */
export function useRecruitingFields() {
  return useQuery({
    queryKey: ['fields', 'recruiting'],
    queryFn: async () =>
      (
        await apiFetch<{ items: Field[] }>('/v1/fields?recruiting=true')
      ).items.filter((field) => field.programCount > 0),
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
