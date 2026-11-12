'use client';

import { Fragment, type ReactNode } from 'react';
import {
  ActivityRow,
  ActivityRowSkeleton,
  Button,
  DateHeader,
  Icon,
  RowList,
  Svg,
  Text,
  type Activity,
} from '@dearby/design-system';
import {
  bundlesOf,
  dayKeyAt,
  dayOf,
  FeedRow,
  feedRow,
  flattenActivities,
  groupByDay,
  nowMinute,
  useActivityList,
  type FeedStatus,
} from '@/entities/activity';
import { useNow } from '@/shared/lib';
import {
  CALENDAR_CLOCK_ICON,
  CARDS_ICON,
  INBOX_ICON,
  LoadError,
  LoadingRegion,
} from '@/shared/ui';

/** 홈 섹션(시안 .h2 · .sub2): 섹션 제목 22/700과 그 아래 보조 줄(정렬 기준). 시안의 제목 꺾쇠는 갈 곳(전체 화면)이 생길 때 둔다 */
function Section({
  id,
  title,
  sub,
  children,
}: {
  id: string;
  title: string;
  sub?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="mt-4 first:mt-0">
      <Text
        id={id}
        variant="section"
        className="mb-2.5 flex items-center gap-1 [&_svg]:size-[17px] [&_svg]:text-muted-foreground"
      >
        {title}
      </Text>
      {sub && (
        <Text as="p" variant="caption" tone="muted" className="-mt-1.5 mb-1">
          {sub}
        </Text>
      )}
      {children}
    </section>
  );
}

/**
 * 빈 묶음(#192 · #194 사용자 결정): 작은 보조색 아이콘(위)과 그 아래 한 줄 또는 버튼, 가운데 정렬. 설명 줄은 없다.
 * 아이콘 뜻은 앱과 같다: 내 활동 = 카드 묶음, 지원할 수 있는 활동 = 받은 편지함, 모집 예정인 활동 = 달력과 시계
 */
function EmptyState({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 py-4 text-center">
      <span className="text-muted-foreground [&_svg]:size-7">
        <Svg src={icon} />
      </span>
      {children}
    </div>
  );
}

const emptyText = (text: string) => (
  <Text as="p" variant="body" tone="muted">
    {text}
  </Text>
);

/**
 * 내 활동(시안 틀 ①): 상태 순서(참여 중 → 대기 중 → 선발 중, 다섯 개까지), 같은 상태 안에서는 다음 일정이 가까운 순으로 이미 정렬한 행을 받는다.
 * 홈의 왼쪽 칸 대기열 카드 아래(entities/participation의 useMyActivities · myRow). 묶음은 늘 있다(#192):
 * 로그인하지 않았으면 그 자리에 로그인 버튼 한 줄, 받는 동안(로그인 상태를 되찾는 동안 포함)은 스켈레톤, 비면 한 줄
 */
export function MyActivities({
  rows,
  loading,
  onLogin,
  selectedId,
  onSelect,
}: {
  rows: Activity[];
  loading?: boolean;
  /** 로그인하지 않았을 때 */
  onLogin?: () => void;
  selectedId?: string;
  onSelect: (row: Activity) => void;
}) {
  return (
    <Section id="home-mine" title="내 활동">
      {onLogin ? (
        <EmptyState icon={CARDS_ICON}>
          <Button type="button" variant="mint" size="sm" onClick={onLogin}>
            로그인하고 내 활동 보기
          </Button>
        </EmptyState>
      ) : loading ? (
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
 * 불러오는 동안은 행 스켈레톤, 실패하면 다시 시도. 묶음은 늘 있고 비면 한 줄(empty, #192).
 * 목록이 길면 "활동 더 보기"로 다음 쪽을 이어 받는다
 */
export function FeedSection({
  id,
  title,
  sub,
  status,
  empty,
  selectedId,
  onSelect,
}: {
  id: string;
  title: string;
  sub: string;
  status: Exclude<FeedStatus, 'CLOSED'>;
  /** 비었을 때의 한 줄 */
  empty: string;
  selectedId?: string;
  onSelect: (row: Activity) => void;
}) {
  const list = useActivityList(status);
  const nowMin = nowMinute(useNow(60_000));
  const activities = flattenActivities(list.data);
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
      {list.hasNextPage && (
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

/** 목록 끝의 "발견에서 모두 보기"(시안 .more). 발견 화면이 아직 없어 누를 곳이 없다 */
export function SeeAll() {
  return (
    <Button variant="mint" block className="mt-4.5">
      발견에서 모두 보기
      <Icon name="chevronRight" className="size-3.5!" />
    </Button>
  );
}
