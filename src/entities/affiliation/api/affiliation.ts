'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Program } from '@/entities/program';
import { authorizedFetch, useSession } from '@/entities/session';
import { ApiError, apiFetch } from '@/shared/api';
import { isUuid } from '@/shared/lib';
import type {
  Affiliation,
  ClubRequest,
  ClubRequestInput,
  MyAffiliations,
  ProgramRegistration,
} from '../model/types';

// 소속 인증 · 활동 등록 · 동아리 등록 요청(dearby-server docs/api/affiliation.md). 내 것은 사용자마다 따로 둔다

const useUserId = () => useSession((state) => state.user?.id ?? null);
const mineKey = (userId: string | null) => ['affiliations', 'me', userId];
const requestsKey = (userId: string | null) => ['club-requests', 'me', userId];
const registrationKey = (programId: string) => [
  'program',
  programId,
  'registration',
];

/** 내 소속(인증한 소속과 동아리 소속) */
export function useMyAffiliations({ enabled = true } = {}) {
  const userId = useUserId();
  return useQuery({
    queryKey: mineKey(userId),
    queryFn: () => authorizedFetch<MyAffiliations>('/v1/affiliations/me'),
    enabled: enabled && userId !== null,
  });
}

/**
 * 소속 인증(POST /v1/affiliations {organizationId, idToken}): 기관 주소로 받은 Firebase 이메일 링크의 ID 토큰을 보낸다.
 * 같은 조직을 다시 인증하면 기한이 1년 뒤로 바뀐다. 되면 내 소속을 다시 받는다
 */
export function useVerifyAffiliation() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { organizationId: string; idToken: string }) =>
      authorizedFetch<Affiliation>('/v1/affiliations', {
        method: 'POST',
        body,
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: mineKey(userId) }),
  });
}

/** 인증한 소속 지우기(DELETE /v1/affiliations/{id}) */
export function useRemoveAffiliation() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      authorizedFetch<void>(`/v1/affiliations/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: mineKey(userId) }),
  });
}

/** 프로그램을 등록한 조직(토큰 없이). 등록이 없으면(204) · 없는 서버(404)면 null */
export function useProgramRegistration(programId: string) {
  return useQuery({
    queryKey: registrationKey(programId),
    queryFn: async () => {
      try {
        return (
          (await apiFetch<ProgramRegistration | undefined>(
            `/v1/programs/${encodeURIComponent(programId)}/registration`,
          )) ?? null
        );
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
    enabled: isUuid(programId),
    meta: { public: true },
  });
}

/**
 * 프로그램을 조직에 등록 · 바꾸기(PUT {organizationId}) · 떼기(DELETE, organizationId가 null). program.edit이고 그 조직의 소속이어야 한다.
 * 참가 기록이 생긴 뒤에는 409 REGISTRATION_LOCKED
 */
export function useSetRegistration(programId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (organizationId: string | null) =>
      organizationId
        ? authorizedFetch<ProgramRegistration>(
            `/v1/programs/${encodeURIComponent(programId)}/registration`,
            { method: 'PUT', body: { organizationId } },
          )
        : (await authorizedFetch<void>(
            `/v1/programs/${encodeURIComponent(programId)}/registration`,
            { method: 'DELETE' },
          ),
          null),
    onSuccess: (registration) => {
      queryClient.setQueryData(registrationKey(programId), registration);
      return queryClient.invalidateQueries({ queryKey: ['organizations'] });
    },
  });
}

/** 조직(과 모든 하위 조직)에 등록된 공개 프로그램(토큰 없이, 등록 순). 없는 서버(404)면 빈 목록 */
export function useRegisteredPrograms(organizationId: string) {
  return useQuery({
    queryKey: ['organizations', organizationId, 'registered-programs'],
    queryFn: async () => {
      try {
        return await apiFetch<{ items: Program[]; totalCount: number }>(
          `/v1/organizations/${encodeURIComponent(organizationId)}/registered-programs`,
        );
      } catch (error) {
        if (error instanceof ApiError && error.status === 404)
          return { items: [], totalCount: 0 };
        throw error;
      }
    },
    meta: { public: true },
  });
}

/** 내 동아리 등록 요청(최근 순) */
export function useMyClubRequests({ enabled = true } = {}) {
  const userId = useUserId();
  return useQuery({
    queryKey: requestsKey(userId),
    queryFn: async () =>
      (await authorizedFetch<{ items: ClubRequest[] }>('/v1/club-requests/me'))
        .items,
    enabled: enabled && userId !== null,
  });
}

/** 동아리 등록 요청(POST /v1/club-requests). 운영자가 확인해 만든다 */
export function useRequestClub() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ClubRequestInput) =>
      authorizedFetch<ClubRequest>('/v1/club-requests', {
        method: 'POST',
        body,
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: requestsKey(userId) }),
  });
}
