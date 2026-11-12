'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/shared/api';
import type { JobCategory } from '../model/types';

// 운영자가 가끔 바꾸는 짧은 공개 목록(약 80개)이라 한 번 받아 오래 쓴다. 로그인한 사용자가 바뀌어도 지우지 않는다(meta.public)
const HOUR = 60 * 60 * 1000;

/** 직무 분류 나무(GET /v1/job-categories). 검색은 받은 나무 안에서 이름 · 별칭으로 한다(서버 검색 API 없음) */
export function useJobCategories({ enabled = true } = {}) {
  return useQuery({
    queryKey: ['job-categories'],
    queryFn: async () =>
      (await apiFetch<{ items: JobCategory[] }>('/v1/job-categories')).items,
    staleTime: HOUR,
    enabled,
    meta: { public: true },
  });
}
