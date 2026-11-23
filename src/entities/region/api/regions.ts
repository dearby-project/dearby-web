'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/shared/api';

/** 시 · 도 안의 시 · 군 · 구. code는 목록 조건 region에 넣는 값("서울 관악구"), name은 보일 이름 */
export type RegionCity = {
  code: string;
  name: string;
  /** 회차 수 */
  activityCount: number;
  /** 지역 목록의 줄 수(시리즈 수, 지난 시리즈 포함) */
  programCount: number;
};

/** 시 · 도. code는 약칭("서울")이고 region에 그대로 넣는다 */
export type Region = {
  code: string;
  /** 회차 수. 목록 줄 수와 다르다 */
  activityCount: number;
  /** 지역 목록의 줄 수(시리즈 수, 지난 시리즈 포함). 칩은 이것으로 거른다 */
  programCount: number;
  cities: RegionCity[];
};

/**
 * 지역 칩(GET /v1/regions, dearby-server docs/api/region-field.md "지역 목록의 활동 수"): 시 · 도마다 공개 목록의 활동 수와
 * 활동이 있는 시 · 군 · 구. 모든 시 · 도가 오고 목록에 줄이 없는 것은 programCount가 0이다(칩은 화면이 거른다). 공개 데이터라 사용자가 바뀌어도 지우지 않는다
 */
export function useRegions() {
  return useQuery({
    queryKey: ['regions'],
    queryFn: async () => {
      const body = await apiFetch<{ items: Region[] }>('/v1/regions');
      // 활동이 많은 순(서버도 그렇게 주지만 화면이 기대는 순서라 한 번 더 정한다). 같으면 서버 순서를 지킨다
      return [...body.items].sort((a, b) => b.activityCount - a.activityCount);
    },
    meta: { public: true },
  });
}
