'use client';

import type { ReactNode } from 'react';
import { Badge, Skeleton, Text } from '@dearby/design-system';
import {
  dateOf,
  ddayAt,
  ddayLabel,
  minuteAt,
  placeLine,
  useActivityTimeline,
  type Selection,
} from '@/entities/activity';
import {
  ActivityListCard,
  DdayBadge,
  nextOf,
  type CardLine,
  type MyActivity,
} from '@/entities/participation';
import { dueDday } from '@/entities/assignment';
import { useAssignmentTodo } from '@/features/assignments';
import { ProgressBar } from '@/features/activity-timeline';
import { CARDS_ICON, EmptyState, emptyText } from '@/shared/ui';

/** 지원 중 · 참가 중 묶음이 보이는 카드 수(서버가 상태 순으로 준 것의 앞에서부터) */
const SHOWN = 5;

/** 날짜와 시각 글("11월 21일 (토) 14:00") */
const momentLine = (
  at: { date: string; time: string | null },
  nowMin: number,
) => `${dateOf(at, nowMin)}${at.time ? ` ${at.time}` : ''}`;

/** 카드 전체를 덮는 단추(이름이 단추이고 면이 카드를 덮는다) */
function CardButton({
  mine,
  selected,
  onSelect,
}: {
  mine: MyActivity;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <button
      type="button"
      aria-current={selected || undefined}
      onClick={() => onSelect(mine.activityId)}
      className="text-left outline-none after:absolute after:inset-0 after:rounded-lg after:transition-colors hover:after:bg-foreground/5 active:after:bg-foreground/10 focus-visible:after:ring-2 focus-visible:after:ring-ring"
    >
      {mine.activity.name}
    </button>
  );
}

/** 지원 중 카드: 선발 단계가 있으면 "D-3 · 적성진단" 배지, 다음 일정 줄, 글 열 아래 단계 막대. 없으면 "승인 대기"와 안내 한 줄 */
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
  const lines: CardLine[] =
    next && label
      ? [{ icon: 'calendar', label, value: momentLine(next.at, nowMin) }]
      : [];
  return (
    <ActivityListCard
      program={mine.activity.program}
      selected={selected}
      title={<CardButton mine={mine} selected={selected} onSelect={onSelect} />}
      badge={
        staged ? (
          dday && label && next ? (
            <DdayBadge>
              {ddayLabel(dday, label, next.at, nowMin) ?? ''}
            </DdayBadge>
          ) : null
        ) : mine.approvalStatus === 'PENDING' ? (
          <Badge variant="muted" size="sm">
            승인 대기
          </Badge>
        ) : null
      }
      lines={lines}
      note={
        staged || timeline.isPending ? undefined : '결과가 나오면 알려 드려요.'
      }
      bar={staged ? <ProgressBar selection={staged} /> : undefined}
    />
  );
}

/** 지난 선발 단계를 채우고 "활동"을 지금 단계로 둔 막대 재료(선발 단계가 없는 활동은 막대가 없다) */
function participatingBar(selection: Selection | undefined): Selection | null {
  if (!selection || selection.stages.length === 0) return null;
  return {
    ...selection,
    stages: [
      ...selection.stages.map((stage) => ({
        ...stage,
        status: 'PASSED' as const,
      })),
      {
        id: 'activity',
        name: '활동',
        steps: [],
        announcement: null,
        status: 'CURRENT' as const,
      },
    ],
    currentStageId: 'activity',
    awaitingResult: false,
    next: null,
  };
}

/**
 * 참가 중 카드: 지금 낼 과제가 있으면 "D-4 · 과제" 배지와 "과제 3주차 4개 중 1개를 냈어요" 줄,
 * 없으면 다음 일정의 "D-n · 이름" 배지. 다음 일정 줄, 선발을 거친 활동은 글 열 아래에 지난 단계가 채워진 막대
 */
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
  const timeline = useActivityTimeline(mine.activityId, undefined);
  const bar = participatingBar(timeline.data?.selection);
  const next = nextOf(mine, nowMin);
  const due = todo && dueDday(todo.first, nowMin);
  const place = placeLine(mine.resolved.place);
  const badge = todo
    ? due
      ? ddayLabel(due, '과제', todo.first.dueAt, nowMin)
      : null
    : next?.dday && mine.next
      ? ddayLabel(next.dday, next.label, mine.next.at, nowMin)
      : null;
  const lines: CardLine[] = [
    ...(todo
      ? [
          {
            icon: 'check' as const,
            label: '과제',
            value: `${todo.chapter ? `${todo.chapter} ` : ''}${
              todo.count > 1
                ? `${todo.count}개 중 ${todo.done}개를 냈어요`
                : todo.first.title
            }`,
          },
        ]
      : []),
    ...(mine.next && next
      ? [
          {
            icon: 'calendar' as const,
            label: next.label,
            value: momentLine(mine.next.at, nowMin),
          },
        ]
      : place
        ? [{ icon: 'place' as const, label: '장소', value: place }]
        : []),
  ];
  return (
    <ActivityListCard
      program={mine.activity.program}
      selected={selected}
      title={<CardButton mine={mine} selected={selected} onSelect={onSelect} />}
      badge={badge && <DdayBadge>{badge}</DdayBadge>}
      lines={lines}
      bar={bar ? <ProgressBar selection={bar} /> : undefined}
    />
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
            <Skeleton className="h-32 rounded-lg" />
            <Skeleton className="h-32 rounded-lg" />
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
