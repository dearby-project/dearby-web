'use client';

import { useQuery } from '@tanstack/react-query';
import { authorizedFetch, useSession } from '@/entities/session';
import type { Project } from '../model/types';

/** 내 프로젝트(GET /v1/projects/me), 만든 순서. 로그인한 사용자마다 따로 둔다 */
export function useMyProjects() {
  const userId = useSession((state) => state.user?.id ?? null);
  return useQuery({
    queryKey: ['projects', 'me', userId],
    queryFn: async () =>
      (await authorizedFetch<{ items: Project[] }>('/v1/projects/me')).items,
    enabled: userId !== null,
  });
}
