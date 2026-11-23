'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { Icon, RowList, Skeleton, Text } from '@dearby/design-system';
import { type MyActivity } from '@/entities/participation';
import { MyActivityDaySections, MyActivityRow } from '@/features/my-activities';
import { useLiveCards } from '@/features/timetable';
import { startNavigation } from '@/shared/lib';
import { CARDS_ICON, EmptyState, emptyText } from '@/shared/ui';

/** 내 활동 행이 보이는 수(서버가 상태 순으로 준 것의 앞에서부터) */
const SHOWN = 5;

/**
 * 홈의 내 활동 본문(시안 ① 간결 행, 계약 02 "홈의 오늘과 내 활동"): 위에서부터 빠른 단추 · Live 카드(today, 시간표 쪽이 그린다. 켜진 활동도 아래 줄에 그대로 남는다) ·
 * 지원 중(선발 중, 서버 순서) · 참가 중(참여 중 · 시작 전). 지원 중 · 참가 중 묶음 제목은 없고(행의 상태 글리프가 구분한다),
 * 줄마다의 다음 날짜(줄의 "D-n · 무엇"과 같은 날)로 묶어 날짜 소제목을 둔다(계약 02 "내 활동 줄의 날짜 묶음").
 * 받는 동안은 행 스켈레톤, 오늘도 지원 중도 참가 중도 없으면 빈 표시 한 줄
 */
export function MyActivityRows({
  items,
  loading,
  nowMin,
  today,
  selectedId,
  onSelect,
}: {
  items: MyActivity[];
  loading: boolean;
  nowMin: number;
  /** 빠른 단추와 오늘 묶음(오늘이 없으면 아무것도 그리지 않는다) */
  today: ReactNode;
  selectedId?: string;
  onSelect: (id: string) => void;
}) {
  // 오늘 일정이 남은 활동은 로고 아래에 LIVE 토글을 둔다(켜짐이면 맨 위 Live 카드, 줄은 그대로 남는다)
  const live = useLiveCards();
  // 호스트의 확인을 기다리는 참여 확인 요청(AWAITING_CONFIRMATION, 지난 활동 추가)은 서버가 선발 중과 갈라 주어 홈에 오지 않는다
  const applying = items
    .filter((mine) => mine.status === 'SELECTING')
    .slice(0, SHOWN);
  const participating = items
    .filter(
      (mine) => mine.status === 'PARTICIPATING' || mine.status === 'WAITING',
    )
    .slice(0, SHOWN);
  const rows = [...applying, ...participating];
  return (
    <>
      {/* 맨 위: 오늘 시간표 단추와 Live 카드(켜진 활동만, 없으면 비어 자리도 없다) */}
      <div className="mb-4 flex flex-col gap-4 empty:hidden">{today}</div>
      <section aria-labelledby="home-mine" className="mt-4 first:mt-0">
        <Text id="home-mine" variant="section" className="mb-2.5">
          {/* 담은 활동 전부를 날짜별로 보는 화면(시안 "내 활동 ›") */}
          <Link
            href="/my-activities"
            onNavigate={() => startNavigation('/my-activities')}
            className="relative touch-target inline-flex items-center gap-1 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            내 활동
            <Icon
              name="chevronRight"
              className="size-[17px] text-muted-foreground"
            />
          </Link>
        </Text>
        {loading ? (
          <RowList>
            {[0, 1, 2].map((i) => (
              <div key={i} aria-hidden className="flex gap-3 py-3">
                <Skeleton className="size-16 rounded-md" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-3 w-1/2" />
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
              </div>
            ))}
          </RowList>
        ) : rows.length > 0 ? (
          <MyActivityDaySections
            items={rows}
            nowMin={nowMin}
            renderRow={(mine) => (
              <MyActivityRow
                key={mine.activityId}
                mine={mine}
                nowMin={nowMin}
                liveToggle={
                  live.toggleable.has(mine.activityId)
                    ? {
                        on: live.shown.has(mine.activityId),
                        onToggle: () => live.toggle(mine.activityId),
                      }
                    : undefined
                }
                selected={mine.activityId === selectedId}
                onSelect={onSelect}
              />
            )}
          />
        ) : (
          <EmptyState icon={CARDS_ICON}>
            {emptyText('아직 참여 중인 활동이 없어요')}
          </EmptyState>
        )}
      </section>
    </>
  );
}
