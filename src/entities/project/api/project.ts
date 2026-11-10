'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authorizedFetch, useSession } from '@/entities/session';
import type { PlayApp, Project, ProjectBody, RelatedApp } from '../model/types';

// 프로젝트는 로그인한 사용자마다 따로 둔다(다른 계정으로 다시 로그인하면 새로 불러온다)
const useUserId = () => useSession((state) => state.user?.id ?? null);
const myProjectsKey = (userId: string | null) => ['projects', 'me', userId];
const projectKey = (id: string, userId: string | null) => [
  'project',
  id,
  userId,
];
const projectPath = (id: string) =>
  `/v1/projects/${encodeURIComponent(id)}` as const;

/** 내 프로젝트(GET /v1/projects/me), 만든 순서 */
export function useMyProjects() {
  const userId = useUserId();
  return useQuery({
    queryKey: myProjectsKey(userId),
    queryFn: async () =>
      (await authorizedFetch<{ items: Project[] }>('/v1/projects/me')).items,
    enabled: userId !== null,
  });
}

/** 프로젝트 하나(GET /v1/projects/{id}). 지금은 주인만 볼 수 있어 남의 프로젝트는 403, 없으면 404다 */
export function useProject(id: string) {
  const userId = useUserId();
  return useQuery({
    queryKey: projectKey(id, userId),
    queryFn: () => authorizedFetch<Project>(projectPath(id)),
    enabled: userId !== null,
  });
}

/** 만들기(POST /v1/projects)·고치기(PUT /v1/projects/{id}, 폼 통째). id가 없으면 만든다 */
export function useSaveProject(id?: string) {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ProjectBody) =>
      authorizedFetch<Project>(id ? projectPath(id) : '/v1/projects', {
        method: id ? 'PUT' : 'POST',
        body,
      }),
    onSuccess: (project) => {
      queryClient.setQueryData(projectKey(project.id, userId), project);
      return queryClient.invalidateQueries({
        queryKey: myProjectsKey(userId),
      });
    },
  });
}

/** 지우기(DELETE /v1/projects/{id}). 딸린 관련 앱·저장소도 함께 지워진다 */
export function useDeleteProject(id: string) {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      authorizedFetch<void>(projectPath(id), { method: 'DELETE' }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: myProjectsKey(userId) }),
  });
}

/**
 * 관련 앱 링크 미리 보기(GET /v1/related-apps/preview?url=). 입력이 0.4초 멈추면 묻는다.
 * App Store에서 찾으면 이름·아이콘·개발자가 오고, 찾지 못했거나 Google Play·웹이면 name이 null이다(이름을 받아 넣는다).
 * 주소가 틀리면 400, App Store 조회가 실패하면 502다. 기다리지 않게 다시 시도하지 않는다
 */
export function useRelatedAppPreview(url: string) {
  const [settled, setSettled] = useState(url);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(url), 400);
    return () => clearTimeout(timer);
  }, [url]);
  return useQuery({
    queryKey: ['related-apps', 'preview', url],
    queryFn: () =>
      authorizedFetch<RelatedApp>(
        `/v1/related-apps/preview?url=${encodeURIComponent(url)}`,
      ),
    enabled: url !== '' && settled === url,
    retry: false,
  });
}

/**
 * Play Console의 내 앱 불러오기(POST /v1/related-apps/google-play). code는 구글 인가 code(한 번만 쓴다),
 * redirectUri는 팝업을 연 페이지의 origin이다. 서버는 구글 토큰을 저장하지 않아 다시 불러오려면 인가부터 다시 받는다
 */
export function useImportPlayApps() {
  return useMutation({
    mutationFn: async (body: { code: string; redirectUri: string }) =>
      (
        await authorizedFetch<{ items: PlayApp[] }>(
          '/v1/related-apps/google-play',
          { method: 'POST', body },
        )
      ).items,
  });
}
