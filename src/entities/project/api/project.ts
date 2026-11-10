'use client';

import { useEffect, useState } from 'react';
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { authorizedFetch, useSession } from '@/entities/session';
import type {
  AppStoreConnectApp,
  AuthorizationCode,
  ContributionCount,
  GitHubRepository,
  PlayApp,
  Project,
  ProjectBody,
  RelatedApp,
} from '../model/types';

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
    queryFn: () => fetchRelatedAppPreview(url),
    enabled: url !== '' && settled === url,
    retry: false,
  });
}

/** 미리 보기 한 번(위 훅과 같은 호출). 목록에서 고른 앱처럼 주소가 이미 정해졌을 때 쓴다 */
export const fetchRelatedAppPreview = (url: string) =>
  authorizedFetch<RelatedApp>(
    `/v1/related-apps/preview?url=${encodeURIComponent(url)}`,
  );

/**
 * App Store Connect의 내 앱 불러오기(POST /v1/related-apps/app-store-connect). token은 브라우저가 키 파일로 서명한 3분짜리 JWT다.
 * 서버가 일부만 읽었으면 truncated가 true다. token이 쿼리 캐시(mutation의 variables)에 남지 않게 훅이 아니라 함수로 둔다
 */
export const importAppStoreConnectApps = (token: string) =>
  authorizedFetch<{ items: AppStoreConnectApp[]; truncated?: boolean }>(
    '/v1/related-apps/app-store-connect',
    { method: 'POST', body: { token } },
  );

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

type GitHubRepositoryPage = {
  items: GitHubRepository[];
  nextPage: number | null;
};

/**
 * 연결한 GitHub 계정의 공개 저장소(GET /v1/social-links/github/repositories?page=), 최근에 push한 순서로 한 쪽에 100개.
 * 저장하지 않는 목록이라 시트를 열 때마다 새로 받고(gcTime 0), 호출 횟수 제한이 있어 스스로 다시 시도하지 않는다
 */
export function useGitHubRepositories(enabled: boolean) {
  const userId = useUserId();
  return useInfiniteQuery({
    queryKey: ['github-repositories', userId],
    queryFn: ({ pageParam }) =>
      authorizedFetch<GitHubRepositoryPage>(
        `/v1/social-links/github/repositories?page=${pageParam}`,
      ),
    initialPageParam: 1,
    getNextPageParam: (last) => last.nextPage,
    enabled: enabled && userId !== null,
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
}

/**
 * 사용자가 Dearby GitHub App에 내어 준 저장소(비공개·조직 포함, POST /v1/social-links/github/repositories).
 * code는 한 번만 쓸 수 있어 쪽을 나누지 않고 한 번에 모두 온다. 서버가 상한이나 기한에 걸려 일부만 읽었으면 truncated가 true다
 */
export function useImportGitHubRepositories() {
  return useMutation({
    mutationFn: (body: AuthorizationCode) =>
      authorizedFetch<{ items: GitHubRepository[]; truncated?: boolean }>(
        '/v1/social-links/github/repositories',
        { method: 'POST', body },
      ),
  });
}

/**
 * 내 GitHub 기여 수 세기(POST /v1/social-links/github/contributions). 1~10개, 보낸 순서로 온다.
 * 서버가 센 숫자를 7일 동안 기록해 두었다가 프로젝트를 저장할 때 저장소에 붙이므로 저장 본문에는 숫자를 넣지 않는다.
 * 사용자마다 10분에 5번이라(429 GITHUB_CONTRIBUTIONS_RATE_LIMITED) 저장소를 넣을 때와 다시 세기를 누를 때만 부른다
 */
export const countGitHubContributions = async (fullNames: string[]) =>
  (
    await authorizedFetch<{ items: ContributionCount[] }>(
      '/v1/social-links/github/contributions',
      { method: 'POST', body: { fullNames } },
    )
  ).items;
