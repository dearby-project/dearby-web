'use client';

import { useEffect, useState } from 'react';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { authorizedFetch, useSession } from '@/entities/session';
import { ApiError } from '@/shared/api';
import { isChangeConflict } from '../lib/contact-verification';
import { isHandleFormat } from '../lib/handle';
import type { HandleProblem, MyProfile, ProfilePatch } from '../model/types';

// 내 프로필은 로그인한 사용자마다 따로 둔다(다른 계정으로 다시 로그인하면 새로 불러온다)
export function useMyProfileKey() {
  const userId = useSession((state) =>
    state.status === 'signedIn' ? (state.user?.id ?? null) : null,
  );
  return ['profile', 'me', userId] as const;
}

/**
 * 내 프로필. 아직 만들지 않았으면 404 PROFILE_NOT_FOUND 오류다(isProfileMissing).
 * enabled가 false면 부르지 않는다(화면 밖에서 필요할 때만 확인하는 곳, 처음 로그인 모달)
 */
export function useMyProfile({ enabled = true }: { enabled?: boolean } = {}) {
  const queryKey = useMyProfileKey();
  return useQuery({
    queryKey,
    queryFn: () => authorizedFetch<MyProfile>('/v1/profiles/me'),
    enabled: enabled && queryKey[2] !== null,
  });
}

/** 프로필을 아직 만들지 않았는지. 이때 만들기 화면을 띄운다 */
export const isProfileMissing = (error: unknown) =>
  error instanceof ApiError && error.code === 'PROFILE_NOT_FOUND';

/** 만들기(POST /v1/profiles). 핸들과 이름만 넣고 나머지는 고치기에서 넣는다 */
export function useCreateProfile() {
  const queryKey = useMyProfileKey();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { handle: string; name: string }) =>
      authorizedFetch<MyProfile>('/v1/profiles', { method: 'POST', body }),
    onSuccess: (profile) => queryClient.setQueryData(queryKey, profile),
  });
}

/**
 * 고치기(PATCH /v1/profiles/me). 프로필 수정의 적용하기 · 소셜 링크와 링크 시트 · 핸들 바꾸기가 함께 쓴다.
 * 본문을 함수로 주면 보내는 순간의 캐시(앞 고치기까지 반영된 내 프로필)로 만든다. 같은 scope라 차례대로 보내므로
 * 배열을 통째로 바꾸는 고치기끼리(시트 저장 직후 적용하기) 앞의 것을 덮지 않는다. 함수가 null을 주면(고칠 항목이 앞 고치기로 이미 없다) 보내지 않는다.
 * 캐시를 읽기 전과 응답을 넣기 전에 진행 중인 내 프로필 조회(창 초점 · 다시 연결)를 멈춘다: 늦게 온 옛 값이 캐시를 덮으면 다음 고치기가
 * 옛 배열로 본문을 만들어 방금 넣은 항목을 지운다. 성공하면 응답을 넣은 뒤 진행 중이던 조회(다른 고치기의 invalidate 등)를 다시 건다
 */
export function useUpdateProfile() {
  const queryKey = useMyProfileKey();
  const queryClient = useQueryClient();
  return useMutation({
    scope: { id: 'profile-me' },
    mutationFn: async (
      body: ProfilePatch | ((profile: MyProfile) => ProfilePatch | null),
    ) => {
      await queryClient.cancelQueries({ queryKey });
      const latest = queryClient.getQueryData<MyProfile>(queryKey)!;
      const patch = typeof body === 'function' ? body(latest) : body;
      return patch
        ? authorizedFetch<MyProfile>('/v1/profiles/me', {
            method: 'PATCH',
            body: patch,
          })
        : latest;
    },
    onSuccess: (profile) => applyProfile(queryClient, queryKey, profile),
    // 다른 기기 · 탭에서 이메일 · 전화가 인증으로 바뀐 뒤 옛 값을 보낸 경우다: 캐시가 낡았으니 다시 불러온다
    onError: (error) => {
      if (isChangeConflict(error))
        void queryClient.invalidateQueries({ queryKey });
    },
  });
}

/**
 * 서버가 준 내 프로필로 캐시를 바꾼다(고치기 · 이메일 · 전화 인증 성공). 진행 중이던 내 프로필 조회는 먼저 멈춰 늦게 온 옛 값이 덮지 않게 하고,
 * 바꾼 뒤에 다시 건다(다른 고치기의 invalidate 등)
 */
export async function applyProfile(
  queryClient: QueryClient,
  queryKey: readonly unknown[],
  profile: MyProfile,
) {
  const fetching = queryClient.isFetching({ queryKey }) > 0;
  await queryClient.cancelQueries({ queryKey });
  queryClient.setQueryData(queryKey, profile);
  if (fetching) void queryClient.invalidateQueries({ queryKey });
}

/**
 * GitHub 연결(POST /v1/social-links/github): 팝업으로 받은 인가 code를 보내고 내 프로필을 다시 받는다(프로젝트 폼의 "GitHub 연결하고 가져오기").
 * 프로필 수정의 연결은 GitHub 화면을 다녀오는 흐름이라 features에 있다. 새로 연결한 GitHub는 비공개로 시작한다
 */
export function useConnectGitHub() {
  const queryKey = useMyProfileKey();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      code: string;
      codeVerifier: string;
      redirectUri: string;
    }) =>
      authorizedFetch<unknown>('/v1/social-links/github', {
        method: 'POST',
        body,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });
}

/**
 * 연결한 GitHub의 공개 여부 바꾸기(PATCH)·끊기(DELETE /v1/social-links/github). true·false면 공개 여부를 바꾸고 null이면 끊는다.
 * GitHub는 고치기의 socialLinks로 바꿀 수 없어 따로 부르고 바로 저장된다. 연결은 GitHub 화면을 다녀오는 흐름이라 features에 있다.
 */
export function useChangeGitHub() {
  const queryKey = useMyProfileKey();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (isPublic: boolean | null) =>
      isPublic === null
        ? authorizedFetch<void>('/v1/social-links/github', {
            method: 'DELETE',
          }).then(() => null)
        : authorizedFetch<MyProfile['socialLinks'][number]>(
            '/v1/social-links/github',
            { method: 'PATCH', body: { public: isPublic } },
          ),
    onSuccess: (github) =>
      queryClient.setQueryData<MyProfile>(
        queryKey,
        (profile) =>
          profile && {
            ...profile,
            // 소셜 링크는 종류 순서로 오고 github가 맨 앞이다
            socialLinks: [
              ...(github ? [github] : []),
              ...profile.socialLinks.filter((link) => link.type !== 'github'),
            ],
          },
      ),
  });
}

/**
 * 디스코드 연락처의 공개 여부 바꾸기(PATCH /v1/contacts/discord). 디스코드는 입력하지 않고 연결한 계정에서 가져와
 * 고치기의 contacts로 바꿀 수 없어 따로 부르고 바로 저장된다. 연결은 디스코드 화면을 다녀오는 흐름이라 features에 있다.
 */
export function useSetDiscordPublic() {
  const queryKey = useMyProfileKey();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (isPublic: boolean) =>
      authorizedFetch<MyProfile['contacts'][number]>('/v1/contacts/discord', {
        method: 'PATCH',
        body: { public: isPublic },
      }),
    onSuccess: (discord) =>
      queryClient.setQueryData<MyProfile>(
        queryKey,
        (profile) =>
          profile && {
            ...profile,
            contacts: profile.contacts.map((contact) =>
              contact.type === 'discord' ? discord : contact,
            ),
          },
      ),
  });
}

/** 핸들 확인 결과: 비어 있음·확인 중·쓸 수 있음·쓸 수 없는 까닭·확인 실패 */
export type HandleCheck =
  'empty' | 'checking' | 'available' | HandleProblem | 'failed';

/**
 * 핸들을 쓸 수 있는지(GET /v1/profiles/handle/{handle}). 형식은 웹이 먼저 보고, 맞을 때만 입력이 0.3초 멈추면 묻는다.
 * 내 지금 핸들은 쓸 수 있다고 온다.
 */
export function useHandleCheck(handle: string): HandleCheck {
  const [settled, setSettled] = useState(handle);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(handle), 300);
    return () => clearTimeout(timer);
  }, [handle]);
  const formatted = isHandleFormat(handle);
  const { data, isError } = useQuery({
    queryKey: ['profile', 'handle', handle],
    queryFn: () =>
      authorizedFetch<{ available: boolean; reason: HandleProblem | null }>(
        `/v1/profiles/handle/${encodeURIComponent(handle)}`,
      ),
    enabled: formatted && settled === handle,
  });
  if (!handle) return 'empty';
  if (!formatted) return 'HANDLE_INVALID';
  if (data) return data.available ? 'available' : (data.reason ?? 'failed');
  return isError ? 'failed' : 'checking';
}
