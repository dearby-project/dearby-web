'use client';

import { Fragment } from 'react';
import Link from 'next/link';
import {
  ActivityRow,
  ActivityRowSkeleton,
  Button,
  DateHeader,
  Icon,
  RowList,
  Text,
  type Activity,
} from '@dearby/design-system';
import {
  bundlesOf,
  dayKeyAt,
  dayOf,
  FeedRow,
  feedRow,
  flattenDiscover,
  groupByDay,
  nowMinute,
  useDiscoverList,
  type FeedStatus,
} from '@/entities/activity';
import { startNavigation, useNow } from '@/shared/lib';
import {
  CALENDAR_CLOCK_ICON,
  CARDS_ICON,
  EmptyState,
  emptyText,
  INBOX_ICON,
  LoadError,
  LoadingRegion,
  Section,
} from '@/shared/ui';

/**
 * 내 활동(시안 틀 ①): 상태 순서(참여 중 → 대기 중 → 선발 중, 다섯 개까지), 같은 상태 안에서는 다음 일정이 가까운 순으로 이미 정렬한 행을 받는다.
 * 홈의 왼쪽 칸 대기열 카드 아래(entities/participation의 useMyActivities · myRow). 묶음은 늘 있다(#192):
 * 받는 동안(로그인 상태를 되찾는 동안 포함)은 스켈레톤, 비면(로그인하지 않았을 때도) 아이콘과 한 줄.
 * 로그아웃 홈의 로그인 안내는 맞춤 대기열 카드가 맡아 여기에 버튼을 두지 않는다(시안 ②, 2026-11-12 조율 결정)
 */
export function MyActivities({
  rows,
  loading,
  selectedId,
  onSelect,
}: {
  rows: Activity[];
  loading?: boolean;
  selectedId?: string;
  onSelect: (row: Activity) => void;
}) {
  return (
    <Section id="home-mine" title="내 활동">
      {loading ? (
        <RowList>
          <ActivityRowSkeleton />
          <ActivityRowSkeleton />
          <ActivityRowSkeleton />
        </RowList>
      ) : rows.length === 0 ? (
        <EmptyState icon={CARDS_ICON}>
          {emptyText('아직 참여 중인 활동이 없어요')}
        </EmptyState>
      ) : (
        <RowList>
          {rows.map((row) => (
            <ActivityRow
              key={row.id}
              a={row}
              selected={row.id === selectedId}
              onSelect={onSelect}
            />
          ))}
        </RowList>
      )}
    </Section>
  );
}

/**
 * 모집 목록 한 섹션(시안 틀 ①의 "지원할 수 있는 활동" · "모집 예정인 활동"): 서버가 정렬한 목록을 날짜 소제목으로 묶는다.
 * 목록은 발견 목록(GET /v1/discover/activities)이라 한 줄이 프로그램(계약의 시리즈) 하나이고 대표 회차를 보여 준다(계약 "한 줄의 단위"). 줄의 모양은 그대로다.
 * 불러오는 동안은 행 스켈레톤, 실패하면 다시 시도. 묶음은 늘 있고 비면 한 줄(empty, #192).
 * 목록이 길면 "활동 더 보기"로 다음 쪽을 이어 받는다. preview를 주면 처음 몇 개만 보여 주고 "모두 보기"로 전체 목록 화면을 연다
 */
export function FeedSection({
  id,
  title,
  sub,
  status,
  empty,
  preview,
  selectedId,
  onSelect,
}: {
  id: string;
  title: string;
  sub: string;
  status: Exclude<FeedStatus, 'CLOSED'>;
  /** 처음 이만큼만 받아 보여 주고 다음 쪽이 있으면 끝에 전체 목록(/activities)을 여는 "모두 보기"를 둔다(홈의 지원할 수 있는 활동). 없으면 "활동 더 보기"로 끝까지 이어 받는다 */
  preview?: number;
  /** 비었을 때의 한 줄 */
  empty: string;
  selectedId?: string;
  onSelect: (row: Activity) => void;
}) {
  const list = useDiscoverList({ status, size: preview });
  const nowMin = nowMinute(useNow(60_000));
  const activities = flattenDiscover(list.data);
  // 처음 몇 개만 받았고 다음 쪽이 있으면 전체 목록으로 가는 "모두 보기"를 둔다
  const more = preview !== undefined && list.hasNextPage;
  if (list.isPending)
    return (
      <Section id={id} title={title} sub={sub}>
        <LoadingRegion loading>
          <RowList>
            <ActivityRowSkeleton />
            <ActivityRowSkeleton />
            <ActivityRowSkeleton />
          </RowList>
        </LoadingRegion>
      </Section>
    );
  if (list.isError && !list.data)
    return (
      <Section id={id} title={title} sub={sub}>
        <LoadError
          center
          message={`${title}을 불러오지 못했어요`}
          onRetry={() => void list.refetch()}
        />
      </Section>
    );
  if (activities.length === 0)
    return (
      <Section id={id} title={title}>
        <EmptyState icon={status === 'OPEN' ? INBOX_ICON : CALENDAR_CLOCK_ICON}>
          {emptyText(empty)}
        </EmptyState>
      </Section>
    );
  const today = dayOf(dayKeyAt(nowMin));
  return (
    <Section id={id} title={title} sub={sub}>
      {groupByDay(activities, status).map((group, index) => (
        // 쪽 사이 이동으로 같은 날짜가 떨어져 두 번 나올 수 있어 순서를 key에 더한다
        <Fragment key={`${group.day}-${index}`}>
          {group.day && <DateHeader date={dayOf(group.day)} today={today} />}
          <RowList>
            {group.items.map((activity) => (
              <FeedRow
                key={activity.id}
                row={feedRow(activity, status)}
                bundles={bundlesOf(activity)}
                selected={activity.id === selectedId}
                onSelect={onSelect}
              />
            ))}
          </RowList>
        </Fragment>
      ))}
      {more && <SeeAll />}
      {preview === undefined && list.hasNextPage && (
        <div className="flex flex-col items-center text-center">
          {list.isFetchNextPageError && (
            <Text as="p" variant="caption" tone="muted" role="alert">
              활동을 더 불러오지 못했어요
            </Text>
          )}
          <Button
            type="button"
            variant="mint"
            size="sm"
            className="mt-3"
            // disabled로 하면 누른 순간 초점을 잃는다
            aria-disabled={list.isFetchingNextPage || undefined}
            aria-busy={list.isFetchingNextPage || undefined}
            onClick={() => {
              if (!list.isFetchingNextPage) void list.fetchNextPage();
            }}
          >
            {list.isFetchingNextPage
              ? '불러오는 중'
              : list.isFetchNextPageError
                ? '다시 불러오기'
                : '활동 더 보기'}
          </Button>
        </div>
      )}
    </Section>
  );
}

/** 지원할 수 있는 활동의 전체 목록 화면 */
export const OPEN_ACTIVITIES_HREF = '/activities';

/** 묶음 끝의 "모두 보기"(시안 .more): 모집 중인 활동의 전체 목록(/activities)을 연다 */
function SeeAll() {
  return (
    <Button asChild variant="mint" block className="mt-4.5">
      <Link
        href={OPEN_ACTIVITIES_HREF}
        aria-label="지원할 수 있는 활동 모두 보기"
        onNavigate={() => startNavigation(OPEN_ACTIVITIES_HREF)}
      >
        모두 보기
        <Icon name="chevronRight" className="size-3.5!" />
      </Link>
    </Button>
  );
}
