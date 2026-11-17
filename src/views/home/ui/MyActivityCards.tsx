'use client';

import type { ReactNode } from 'react';
import {
  Badge,
  Card,
  cn,
  KINDS,
  Skeleton,
  Text,
  type ActivityKind,
} from '@dearby/design-system';
import {
  ddayAt,
  minuteAt,
  placeLine,
  useActivityTimeline,
} from '@/entities/activity';
import { nextOf, type MyActivity } from '@/entities/participation';
import { hostOf } from '@/entities/program';
import { useAssignmentTodo } from '@/features/assignments';
import { ProgressBar } from '@/features/activity-timeline';
import { dueDday } from '@/entities/assignment';
import { CARDS_ICON, EmptyState, emptyText } from '@/shared/ui';

/** 지원 중 · 참가 중 묶음이 보이는 카드 수(서버가 상태 순으로 준 것의 앞에서부터) */
const SHOWN = 5;

/** 카드의 오른쪽 위 배지("D-3 · 발표"). 글이 길면 말줄임 */
function DdayBadge({ children }: { children: string }) {
  return (
    <Badge className="max-w-40">
      <span className="truncate tabular-nums">{children}</span>
    </Badge>
  );
}

/**
 * 내 활동 카드 하나(시안 14번 "홈의 내 활동"): 그림자 카드(라운드 16, 안쪽 여백 16), 윗줄은 종류 · 조직(11), 활동 이름(15/700), 오른쪽 위 배지.
 * 카드 전체가 활동 상세를 여는 하나의 단추다(이름이 그 단추이고 면이 카드를 덮는다). 넓은 화면에서 고른 카드는 민트 면
 */
function ActivityCard({
  mine,
  selected,
  onSelect,
  badge,
  children,
}: {
  mine: MyActivity;
  selected: boolean;
  onSelect: (id: string) => void;
  badge?: ReactNode;
  children?: ReactNode;
}) {
  const { activity } = mine;
  const kind = KINDS[activity.program.kind as ActivityKind]?.label;
  const host = hostOf(activity.program).text;
  return (
    <Card
      className={cn(
        'relative flex flex-col gap-3 p-4 transition-colors',
        selected && 'bg-accent',
      )}
    >
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-px">
          <Text as="p" variant="micro" tone="muted" truncate>
            {[kind, host].filter(Boolean).join(' · ')}
          </Text>
          <Text as="p" variant="body" weight="bold" className="leading-[1.4]">
            <button
              type="button"
              aria-current={selected || undefined}
              onClick={() => onSelect(activity.id)}
              className="text-left outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring"
            >
              {activity.name}
            </button>
          </Text>
        </div>
        {badge && <div className="shrink-0 pt-0.5">{badge}</div>}
      </div>
      {children}
    </Card>
  );
}

/** 지원 중 카드: 선발 단계가 있으면 "D-3 · 발표" 배지와 단계 막대, 없으면 "승인 대기"와 안내 한 줄 */
function ApplyingCard({
  mine,
  nowMin,
  selected,
  onSelect,
}: {
  mine: MyActivity;
  nowMin: number;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  // 로그인한 사용자의 내 구분으로 받는다(트랙을 주지 않으면 서버가 내 참가 기록의 구분을 쓴다)
  const timeline = useActivityTimeline(mine.activityId, undefined);
  const selection = timeline.data?.selection;
  const staged = selection && selection.stages.length > 0 ? selection : null;
  const next = staged?.next;
  const label =
    next &&
    (next.kind === 'ANNOUNCEMENT'
      ? '발표'
      : staged?.stages
          .flatMap((stage) => stage.steps)
          .find((step) => step.scheduleId === next.scheduleId)?.title);
  const dday =
    next && label
      ? ddayAt(
          minuteAt(next.at, next.kind === 'ANNOUNCEMENT' ? 'end' : 'start'),
          nowMin,
        )
      : undefined;
  return (
    <ActivityCard
      mine={mine}
      selected={selected}
      onSelect={onSelect}
      badge={
        staged ? (
          dday && label ? (
            <DdayBadge>{`${dday} · ${label}`}</DdayBadge>
          ) : null
        ) : mine.approvalStatus === 'PENDING' ? (
          <Badge variant="muted" size="sm">
            승인 대기
          </Badge>
        ) : null
      }
    >
      {staged ? (
        <ProgressBar selection={staged} />
      ) : timeline.isPending ? (
        <Skeleton className="h-9" />
      ) : (
        <Text as="p" variant="caption" tone="muted">
          결과가 나오면 알려 드려요.
        </Text>
      )}
    </ActivityCard>
  );
}

/** 참가 중 카드: 지금 할 과제가 있으면 "D-4 · 과제"와 "3주차 과제 4개 중 1개를 냈어요", 없으면 다음 일정과 장소 */
function ParticipatingCard({
  mine,
  nowMin,
  selected,
  onSelect,
}: {
  mine: MyActivity;
  nowMin: number;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const { todo } = useAssignmentTodo(
    mine.activityId,
    mine.activity.program.mode !== 'EVENT',
  );
  const next = nextOf(mine, nowMin);
  const due = todo && dueDday(todo.first, nowMin);
  const place = placeLine(mine.resolved.place);
  const badge = todo
    ? due
      ? `${due} · 과제`
      : null
    : next?.dday
      ? `${next.dday} · ${next.label}`
      : null;
  const line = todo
    ? `${todo.chapter ? `${todo.chapter} ` : ''}${
        todo.count > 1
          ? `과제 ${todo.count}개 중 ${todo.done}개를 냈어요`
          : todo.first.title
      }`
    : place;
  return (
    <ActivityCard
      mine={mine}
      selected={selected}
      onSelect={onSelect}
      badge={badge && <DdayBadge>{badge}</DdayBadge>}
    >
      {line && (
        <Text as="p" variant="caption" tone="muted">
          {line}
        </Text>
      )}
    </ActivityCard>
  );
}

/** 묶음 소제목(시안 17/600 + 보조 13): 오늘 · 지원 중 · 참가 중 */
export function GroupHeading({
  id,
  title,
  sub,
}: {
  id: string;
  title: string;
  sub?: string;
}) {
  return (
    <Text
      id={id}
      as="h3"
      variant="subtitle"
      className="flex items-baseline gap-2"
    >
      {title}
      {sub && (
        <Text as="span" variant="caption" tone="muted" weight="regular">
          {sub}
        </Text>
      )}
    </Text>
  );
}

function Group({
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
    <section aria-labelledby={id} className="flex flex-col gap-2.5">
      <GroupHeading id={id} title={title} sub={sub} />
      {children}
    </section>
  );
}

/**
 * 홈의 내 활동 본문(시안 14번, 계약 02 "홈의 오늘과 내 활동"): 위에서부터 빠른 단추 · 오늘(today, 시간표 쪽이 그린다) ·
 * 지원 중(선발 중, 서버 순서) · 참가 중(참여 중 · 시작 전). 활동마다 카드 하나이고 묶음은 비면 없다.
 * 받는 동안은 카드 스켈레톤 둘, 오늘도 지원 중도 참가 중도 없으면 빈 표시 한 줄
 */
export function MyActivityCards({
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
  const applying = items
    .filter((mine) => mine.status === 'SELECTING')
    .slice(0, SHOWN);
  const participating = items
    .filter(
      (mine) => mine.status === 'PARTICIPATING' || mine.status === 'WAITING',
    )
    .slice(0, SHOWN);
  return (
    <section aria-labelledby="home-mine" className="mt-4 first:mt-0">
      <Text id="home-mine" variant="section" className="mb-2.5">
        내 활동
      </Text>
      <div className="flex flex-col gap-4">
        {today}
        {loading ? (
          <div aria-hidden className="flex flex-col gap-2.5">
            <Skeleton className="h-24 rounded-lg" />
            <Skeleton className="h-24 rounded-lg" />
          </div>
        ) : (
          <>
            {applying.length > 0 && (
              <Group id="home-applying" title="지원 중" sub="발표가 가까운 순">
                {applying.map((mine) => (
                  <ApplyingCard
                    key={mine.activityId}
                    mine={mine}
                    nowMin={nowMin}
                    selected={mine.activityId === selectedId}
                    onSelect={onSelect}
                  />
                ))}
              </Group>
            )}
            {participating.length > 0 && (
              <Group id="home-participating" title="참가 중">
                {participating.map((mine) => (
                  <ParticipatingCard
                    key={mine.activityId}
                    mine={mine}
                    nowMin={nowMin}
                    selected={mine.activityId === selectedId}
                    onSelect={onSelect}
                  />
                ))}
              </Group>
            )}
            {applying.length === 0 && participating.length === 0 && (
              <EmptyState icon={CARDS_ICON}>
                {emptyText('아직 참여 중인 활동이 없어요')}
              </EmptyState>
            )}
          </>
        )}
      </div>
    </section>
  );
}
