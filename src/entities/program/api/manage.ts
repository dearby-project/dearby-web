'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authorizedFetch, useSession } from '@/entities/session';
import type { Permissions, Program, ProgramBody } from '../model/types';

// 사용자가 여는 프로그램(docs/api/program.md "사용자가 여는 프로그램", role.md "내 권한"). 로그인한 사용자마다 따로 둔다

const useUserId = () => useSession((state) => state.user?.id ?? null);
const myProgramsKey = (userId: string | null) => ['programs', 'mine', userId];
const permissionsKey = (id: string, userId: string | null) => [
  'program',
  id,
  'permissions',
  userId,
];
const programPath = (id: string) =>
  `/v1/programs/${encodeURIComponent(id)}` as const;

/** 내가 운영하는 프로그램(GET /v1/my-programs, 이름 순, 쪽 없음) */
export function useMyPrograms() {
  const userId = useUserId();
  return useQuery({
    queryKey: myProgramsKey(userId),
    queryFn: async () =>
      (await authorizedFetch<{ items: Program[] }>('/v1/my-programs')).items,
    enabled: userId !== null,
  });
}

/**
 * 이 프로그램에서 내 권한(GET /v1/programs/{id}/my-permissions). 로그인했을 때만 부른다.
 * 화면은 이것으로 개설자 보기(새 회차 열기 · 수정 · 지우기)를 보이고, 판정은 서버가 다시 한다
 */
export function useProgramPermissions(id: string) {
  const userId = useUserId();
  return useQuery({
    queryKey: permissionsKey(id, userId),
    queryFn: () =>
      authorizedFetch<Permissions>(`${programPath(id)}/my-permissions`),
    enabled: userId !== null,
  });
}

/** 수정할 프로그램(GET /v1/programs/{id}). 토큰을 붙여 숨긴 프로그램도 운영하는 사람에게는 열린다 */
export function useManagedProgram(id: string) {
  const userId = useUserId();
  return useQuery({
    queryKey: ['program', id, 'managed', userId],
    queryFn: () => authorizedFetch<Program>(programPath(id)),
    enabled: userId !== null,
  });
}

/** 태그 사전(GET /v1/tags, 이름 순). 한 쪽 100개까지만 받는다 */
export function useTags() {
  return useQuery({
    queryKey: ['tags'],
    queryFn: async () =>
      (
        await authorizedFetch<{ items: { id: string; name: string }[] }>(
          '/v1/tags?size=100',
        )
      ).items,
    staleTime: 10 * 60_000,
  });
}

/** 만들기(POST /v1/programs, organizationId 없이: 사용자가 여는 프로그램)·고치기(PUT, 전체 바꾸기). id가 없으면 만든다 */
export function useSaveProgram(id?: string) {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ProgramBody) =>
      authorizedFetch<Program>(id ? programPath(id) : '/v1/programs', {
        method: id ? 'PUT' : 'POST',
        body,
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: myProgramsKey(userId) }),
  });
}

/** 지우기(DELETE /v1/programs/{id}, 개설자만). 활동이 있으면 409 HAS_ACTIVITIES */
export function useDeleteProgram(id: string) {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      authorizedFetch<void>(programPath(id), { method: 'DELETE' }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: myProgramsKey(userId) }),
  });
}
