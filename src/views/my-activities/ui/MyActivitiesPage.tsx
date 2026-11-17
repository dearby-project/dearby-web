'use client';

import { Fragment } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, RowList, Skeleton } from '@dearby/design-system';
import { DayHeader, nowMinute, prefetchActivity } from '@/entities/activity';
import {
  isPersonal,
  useMyActivityHistory,
  type MyEntry,
} from '@/entities/participation';
import { MyActivityRow } from '@/features/my-activities';
import { AddPastActivity, PersonalRow } from '@/features/past-activity';
import { cameFromApp, startNavigation, useNow } from '@/shared/lib';
import {
  CARDS_ICON,
  EmptyState,
  emptyText,
  LoadError,
  LoadingRegion,
} from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';
import { useQueryClient } from '@tanstack/react-query';

/** 내 활동 화면의 자리: 날짜 소제목 하나와 행 셋 */
export function MyActivitiesSkeleton() {
  return (
    <div aria-hidden className="pt-2">
      <Skeleton className="mb-3 h-6 w-32" />
      <RowList>
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex gap-3 py-3">
            <Skeleton className="size-16 rounded-md" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          </div>
        ))}
      </RowList>
    </div>
  );
}

/** 날짜(`date`)가 같은 것끼리 묶는다(서버가 날짜 순으로 준다). 날짜를 모르는 것은 맨 아래 한 묶음 */
function groupByDate(items: MyEntry[]) {
  const groups: { day: string | null; items: MyEntry[] }[] = [];
  for (const item of items) {
    const day = item.date ?? null;
    const last = groups.at(-1);
    if (last?.day === day) last.items.push(item);
    else groups.push({ day, items: [item] });
  }
  return groups;
}

/**
 * 내 활동(/my-activities, 시안 ⑧-0 참여 이력): 담은 활동 전부(지원함 · 찜 · 참여 중 · 끝남)를 날짜별로 이어 놓는다.
 * 날짜 소제목 아래에 홈의 내 활동과 같은 행이고, 과거가 위 · 미래가 아래다(GET /v1/my-activities?sort=DATE).
 * 행을 누르면 활동 화면. 맨 위 "지난 활동 추가"(계약 05)로 Dearby를 쓰기 전에 참여한 활동을 남기고, 목록에 없는 활동의 개인 기록은 링크 없는 행("본인이 기록함", 누르면 고치기 · 지우기)으로 섞인다.
 * 아래 떠 있는 "캘린더 구독" 알약은 설정의 캘린더 구독 화면으로 간다. 시안의 팔로우 탭 · 지도 보기(⑩)는 계약(팔로우 목록은 설정)과 서버(지오코딩 없음)에 없어 그리지 않았다(앱도 같은 기준)
 */
export function MyActivitiesPage({ openPast = false }: { openPast?: boolean }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const list = useMyActivityHistory();
  const nowMin = nowMinute(useNow(60_000));
  const go = (href: string) => {
    startNavigation(href);
    router.push(href);
  };
  const items = list.data ?? [];
  return (
    <AppShell
      active="home"
      title="내 활동"
      back={{ onClick: () => (cameFromApp() ? router.back() : go('/')) }}
      // 시안 ⑧-0의 떠 있는 알약: 이미 있는 캘린더 구독 화면(설정)으로 간다(iOS와 같다)
      floating={
        <div className="flex justify-end">
          <Button
            asChild
            size="lg"
            icon="calendarAdd"
            className="h-14 rounded-full px-5 shadow-lg"
          >
            <Link
              href="/settings/calendar"
              onNavigate={() => startNavigation('/settings/calendar')}
            >
              캘린더 구독
            </Link>
          </Button>
        </div>
      }
    >
      <div className="pt-2">
        <AddPastActivity className="mb-2" defaultOpen={openPast} />
        {list.isPending ? (
          <LoadingRegion loading>
            <MyActivitiesSkeleton />
          </LoadingRegion>
        ) : list.isError && !list.data ? (
          <LoadError
            center
            message="내 활동을 불러오지 못했어요"
            onRetry={() => void list.refetch()}
          />
        ) : items.length === 0 ? (
          <EmptyState icon={CARDS_ICON}>
            {emptyText('아직 담은 활동이 없어요')}
          </EmptyState>
        ) : (
          groupByDate(items).map((group, index) => (
            <Fragment key={`${group.day ?? 'none'}-${index}`}>
              {group.day && <DayHeader day={group.day} nowMin={nowMin} />}
              <RowList>
                {group.items.map((mine) =>
                  isPersonal(mine) ? (
                    <PersonalRow key={mine.personal.id} entry={mine} />
                  ) : (
                    <MyActivityRow
                      key={mine.activityId}
                      mine={mine}
                      nowMin={nowMin}
                      live={false}
                      selected={false}
                      onSelect={(id) => {
                        prefetchActivity(queryClient, id);
                        go(`/activities/${id}`);
                      }}
                    />
                  ),
                )}
              </RowList>
            </Fragment>
          ))
        )}
      </div>
    </AppShell>
  );
}
