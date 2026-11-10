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
  dayOf,
  FeedRow,
  feedRow,
  groupByDay,
  myRow,
  NOW,
  type HomeActivity,
  type MyActivity,
} from '@/entities/activity';

/** 홈 섹션(시안 .h2 · .sub2): 섹션 제목 22/700과 그 아래 보조 줄(정렬 기준). 꺾쇠는 그 목록의 전체 화면으로 가는 표시 */
function Section({
  id,
  title,
  sub,
  chevron,
  children,
}: {
  id: string;
  title: string;
  sub?: string;
  chevron?: boolean;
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
        {chevron && <Icon name="chevronRight" />}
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

/** 담은 활동이 없을 때(시안 틀 ②의 .empty): 민트 네모 64와 달력 아이콘, 굵은 한 줄과 보조 한 줄 */
function NoActivities() {
  return (
    <div className="flex items-center gap-3.5 pb-1 pt-2">
      <div className="grid size-16 shrink-0 place-items-center rounded-md bg-accent text-mint-foreground [&_svg]:size-7">
        <Icon name="calendar" />
      </div>
      <p>
        <Text as="b" variant="innerTitle" block>
          담은 활동이 없어요
        </Text>
        <Text as="span" variant="caption" tone="muted" block>
          아래에서 골라 담아 보세요
        </Text>
      </p>
    </div>
  );
}

/**
 * 내 활동(시안 틀 ①): 상태 순서(참여 중 → 대기 중 → 선발 중), 같은 상태 안에서는 다음 일정이 가까운 순으로 이미 정렬된 목록을 받는다.
 * loading이면 로그인 상태를 되찾는 동안의 스켈레톤, 비어 있으면 틀 ②의 빈 상태
 */
export function MyActivities({
  items,
  loading,
  selectedId,
  onSelect,
}: {
  items: { activity: HomeActivity; mine: MyActivity }[];
  loading?: boolean;
  selectedId?: string;
  onSelect: (row: Activity) => void;
}) {
  return (
    <Section id="home-mine" title="내 활동" chevron>
      {loading ? (
        <RowList>
          <ActivityRowSkeleton />
          <ActivityRowSkeleton />
          <ActivityRowSkeleton />
        </RowList>
      ) : items.length === 0 ? (
        <NoActivities />
      ) : (
        <RowList>
          {items.map(({ activity, mine }) => (
            <ActivityRow
              key={activity.id}
              a={myRow(activity, mine, NOW)}
              selected={activity.id === selectedId}
              onSelect={onSelect}
            />
          ))}
        </RowList>
      )}
    </Section>
  );
}

/**
 * 모집 목록 한 섹션(시안 틀 ①의 "지원할 수 있는 활동" · "모집 예정인 활동"): 이미 정렬된 목록을 날짜 소제목으로 묶는다.
 * at은 묶는 기준 시각(마감 또는 모집 시작). 비어 있으면 섹션을 그리지 않는다
 */
export function FeedSection({
  id,
  title,
  sub,
  activities,
  at,
  mine,
  selectedId,
  onSelect,
}: {
  id: string;
  title: string;
  sub: string;
  activities: HomeActivity[];
  at: (activity: HomeActivity) => string;
  mine: MyActivity[];
  selectedId?: string;
  onSelect: (row: Activity) => void;
}) {
  if (activities.length === 0) return null;
  const today = new Date(NOW);
  return (
    <Section id={id} title={title} sub={sub}>
      {groupByDay(activities, at).map((group) => (
        <Fragment key={group.day}>
          <DateHeader date={dayOf(group.day)} today={today} />
          <RowList>
            {group.items.map((activity) => (
              <FeedRow
                key={activity.id}
                row={feedRow(
                  activity,
                  mine.find((m) => m.activityId === activity.id),
                  NOW,
                )}
                bundles={activity.bundles}
                selected={activity.id === selectedId}
                onSelect={onSelect}
              />
            ))}
          </RowList>
        </Fragment>
      ))}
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
