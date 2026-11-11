'use client';

import { Fragment, type ReactNode } from 'react';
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
  flattenActivities,
  groupByDay,
  nowMinute,
  useActivityList,
  type FeedStatus,
} from '@/entities/activity';
import { useNow } from '@/shared/lib';
import { LoadError, LoadingRegion } from '@/shared/ui';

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

/** 빈 목록(시안 틀 ②의 .empty): 민트 네모 64와 달력 아이콘, 굵은 한 줄과 보조 한 줄, 있으면 그 아래 버튼 */
function EmptyRows({
  title,
  sub,
  action,
}: {
  title: string;
  sub: string;
  action?: ReactNode;
}) {
  return (
    <div className="pb-1 pt-2">
      <div className="flex items-center gap-3.5">
        <div className="grid size-16 shrink-0 place-items-center rounded-md bg-accent text-mint-foreground [&_svg]:size-7">
          <Icon name="calendar" />
        </div>
        <p>
          <Text as="b" variant="innerTitle" block>
            {title}
          </Text>
          <Text as="span" variant="caption" tone="muted" block>
            {sub}
          </Text>
        </p>
      </div>
      {action}
    </div>
  );
}

/**
 * 내 활동(시안 틀 ①): 상태 순서(참여 중 → 대기 중 → 선발 중), 같은 상태 안에서는 다음 일정이 가까운 순으로 이미 정렬한 행을 받는다.
 * 내 활동은 서버가 아직 없어(#104) 홈이 그리지 않는다. 서버가 생기면 HomePage의 왼쪽 칸 대기열 카드 아래에 다시 붙인다
 * (이전 예시 판은 커밋 0219237의 sections.tsx와 entities/activity/lib/view.ts의 myRow, feed.ts의 sortMyActivities).
 * loading이면 로그인 상태를 되찾는 동안의 스켈레톤, 비어 있으면 틀 ②의 빈 상태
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
        <EmptyRows title="담은 활동이 없어요" sub="아래에서 골라 담아 보세요" />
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
 * 불러오는 동안은 행 스켈레톤, 실패하면 다시 시도. 비어 있으면 onOpen이 있는 섹션만 짧은 안내와 "활동 열기"를 그리고, 나머지는 섹션을 그리지 않는다
 * (설명은 CTA가 있는 곳에만 둔다).
 * 목록이 길면 "활동 더 보기"로 다음 쪽을 이어 받는다
 */
export function FeedSection({
  id,
  title,
  sub,
  status,
  selectedId,
  onSelect,
  onOpen,
}: {
  id: string;
  title: string;
  sub: string;
  status: Exclude<FeedStatus, 'CLOSED'>;
  selectedId?: string;
  onSelect: (row: Activity) => void;
  onOpen?: () => void;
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
          message={`${title}을 불러오지 못했어요`}
          onRetry={() => void list.refetch()}
        />
      </Section>
    );
  if (activities.length === 0)
    return onOpen ? (
      <Section id={id} title={title}>
        <EmptyRows
          title="모집 중인 활동이 없어요"
          sub="직접 열어 함께할 사람을 모아 보세요"
          action={
            <Button
              type="button"
              variant="mint"
              size="sm"
              className="mt-3"
              onClick={onOpen}
            >
              활동 열기
            </Button>
          }
        />
      </Section>
    ) : null;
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
        <>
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
        </>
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
