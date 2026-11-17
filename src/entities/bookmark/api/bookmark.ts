'use client';

import {
  useInfiniteQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import type { ActivitySummary } from '@/entities/activity';
import type { Program } from '@/entities/program';
import { authorizedFetch, useSession } from '@/entities/session';

// 찜(dearby-server docs/api/participation.md "찜", 2026-11-17 결정: 찜과 "관심 있어요"는 북마크 모양 "찜" 하나).
// 맞춤 대기열 · 활동 상세 어디서 눌러도 같은 찜이고 내 활동의 담은 방식 BOOKMARKED다. 모두 로그인한 회원만 부른다(비로그인은 401)

/** 찜한 활동 한 줄: 대기열 항목과 같은 칸(활동 · 시리즈 · 분야)에 찜한 때 */
export type BookmarkedItem = {
  activity: ActivitySummary;
  program: Program;
  fields: { id: string; name: string }[];
  bookmarkedAt: string;
};

/** 한 쪽. nextCursor가 null이면 마지막 쪽이다 */
export type BookmarksPage = {
  items: BookmarkedItem[];
  nextCursor: string | null;
  /** 보이는 찜한 활동의 전체 수 */
  totalCount: number;
};

const PAGE_SIZE = 20;

const path = (activityId: string): `/v1/${string}` =>
  `/v1/bookmarks/${encodeURIComponent(activityId)}`;

/** 찜하기(PUT, 204). 지원함으로 담은 활동이면 409 ALREADY_APPLIED */
export const putBookmark = (activityId: string) =>
  authorizedFetch<void>(path(activityId), { method: 'PUT' });

/** 찜 취소(DELETE, 204). 찜이 아니어도 204 */
export const deleteBookmark = (activityId: string) =>
  authorizedFetch<void>(path(activityId), { method: 'DELETE' });

/** 찜이 바뀐 뒤: 찜한 활동 목록과 내 활동 목록(찜 라벨), 받아 둔 맞춤 대기열의 찜 표시를 서버 값으로 다시 받는다 */
export function refreshBookmarks(client: QueryClient) {
  return Promise.all([
    client.invalidateQueries({ queryKey: ['bookmarks'] }),
    client.invalidateQueries({ queryKey: ['my-activities'] }),
  ]);
}

/** 찜한 활동(GET /v1/bookmarks/me, 찜한 때 최근 순). 쪽은 서버가 준 cursor로 이어 받는다 */
export function useBookmarks() {
  const userId = useSession((state) => state.user?.id ?? null);
  return useInfiniteQuery({
    queryKey: ['bookmarks', 'me', userId],
    queryFn: ({ pageParam }) =>
      authorizedFetch<BookmarksPage>(
        `/v1/bookmarks/me?size=${PAGE_SIZE}${pageParam ? `&cursor=${encodeURIComponent(pageParam)}` : ''}`,
      ),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: userId !== null,
  });
}

/** 찜한 활동 목록 캐시에서 한 활동을 바로 뺀다(찜 취소를 누른 순간 줄이 사라지게. 실패하면 다시 받는다) */
export function useRemoveBookmarkedLocally() {
  const client = useQueryClient();
  return (activityId: string) =>
    client.setQueriesData<{ pages: BookmarksPage[]; pageParams: unknown[] }>(
      { queryKey: ['bookmarks', 'me'] },
      (data) =>
        data && {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            items: page.items.filter((it) => it.activity.id !== activityId),
            totalCount: Math.max(0, page.totalCount - 1),
          })),
        },
    );
}
