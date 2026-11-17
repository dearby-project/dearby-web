'use client';

import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  ActivityRowSkeleton,
  Button,
  RowList,
  toast,
  type Activity,
} from '@dearby/design-system';
import {
  discoverRow,
  FeedRow,
  nowMinute,
  prefetchActivity,
} from '@/entities/activity';
import {
  deleteBookmark,
  refreshBookmarks,
  useBookmarks,
  useRemoveBookmarkedLocally,
} from '@/entities/bookmark';
import { errorMessage } from '@/shared/api';
import { cameFromApp, startNavigation, useNow } from '@/shared/lib';
import {
  EmptyState,
  emptyText,
  INBOX_ICON,
  LoadError,
  LoadingRegion,
  MoreButton,
} from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

/** 찜한 활동 목록의 자리: 행 셋 */
export function BookmarksSkeleton() {
  return (
    <RowList>
      <ActivityRowSkeleton />
      <ActivityRowSkeleton />
      <ActivityRowSkeleton />
    </RowList>
  );
}

/**
 * 내 프로필의 "찜한 활동"(/profile/bookmarks, 2026-11-17 결정: 찜과 관심 있어요는 북마크 "찜" 하나이고 다시 보는 곳은 여기 하나).
 * 찜한 활동을 찜한 때 최근 순으로 보여 주고(GET /v1/bookmarks/me), 행을 누르면 활동 화면으로 간다. 줄 아래 "찜 취소"로 바로 뺀다
 * (줄이 먼저 사라지고 실패하면 다시 받는다). 모집이 끝난 활동도 남는다(행의 일정 줄이 "모집 마감"으로 알린다)
 */
export function BookmarksPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const list = useBookmarks();
  const removeLocally = useRemoveBookmarkedLocally();
  const nowMin = nowMinute(useNow(60_000));
  const go = (href: string) => {
    startNavigation(href);
    router.push(href);
  };
  const select = (row: Activity) => {
    prefetchActivity(queryClient, row.id);
    go(`/activities/${row.id}`);
  };
  const cancel = (id: string) => {
    removeLocally(id);
    deleteBookmark(id)
      .then(() => refreshBookmarks(queryClient))
      .catch((error: unknown) => {
        toast.error(errorMessage(error, '찜을 취소하지 못했어요'));
        void refreshBookmarks(queryClient);
      });
  };
  const items = list.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <AppShell
      active="profile"
      title="찜한 활동"
      // 내 프로필에서 왔으면 보던 자리로, 주소로 바로 열었으면 내 프로필로 간다
      back={{ onClick: () => (cameFromApp() ? router.back() : go('/profile')) }}
    >
      <div className="pt-2">
        {list.isPending ? (
          <LoadingRegion loading>
            <BookmarksSkeleton />
          </LoadingRegion>
        ) : list.isError && !list.data ? (
          <LoadError
            center
            message="찜한 활동을 불러오지 못했어요"
            onRetry={() => void list.refetch()}
          />
        ) : items.length === 0 ? (
          <EmptyState icon={INBOX_ICON}>
            {emptyText('아직 찜한 활동이 없어요')}
          </EmptyState>
        ) : (
          <>
            <RowList>
              {items.map((item) => (
                <FeedRow
                  key={item.activity.id}
                  row={discoverRow(item.activity, nowMin)}
                  onSelect={select}
                  action={
                    <Button
                      type="button"
                      variant="mint"
                      size="sm"
                      icon="bookmarkFill"
                      aria-label={`${item.activity.name} 찜 취소`}
                      onClick={() => cancel(item.activity.id)}
                    >
                      찜 취소
                    </Button>
                  }
                />
              ))}
            </RowList>
            {list.hasNextPage && (
              <div className="flex flex-col items-center text-center">
                <MoreButton
                  label="활동 더 보기"
                  failedMessage="활동을 더 불러오지 못했어요"
                  fetching={list.isFetchingNextPage}
                  failed={list.isFetchNextPageError}
                  onMore={() => void list.fetchNextPage()}
                />
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
