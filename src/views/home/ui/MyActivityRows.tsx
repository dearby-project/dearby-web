'use client';

import {
  ActivityRow,
  DDay,
  ItemMedia,
  MetaLine,
  RowList,
  Skeleton,
  StatusGlyph,
  Text,
  Thumbnail,
  type Activity,
  type IconName,
  type Step,
} from '@dearby/design-system';
import type { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import {
  dateOf,
  ddayLabel,
  placeLine,
  useActivityTimeline,
  type Selection,
} from '@/entities/activity';
import { dueDday } from '@/entities/assignment';
import { myRow, nextOf, type MyActivity } from '@/entities/participation';
import { KindText } from '@/entities/program';
import { useTodayTimetable } from '@/entities/timetable';
import { useAssignmentTodo } from '@/features/assignments';
import { timetableHref } from '@/features/timetable';
import { CARDS_ICON, EmptyState, emptyText } from '@/shared/ui';
import { startNavigation } from '@/shared/lib';

/** 내 활동 행이 보이는 수(서버가 상태 순으로 준 것의 앞에서부터) */
const SHOWN = 5;
/** 진행 막대에 그리는 단계 수(시안: 넷과 남은 수 "+1") */
const STEPS_SHOWN = 4;

/** 진행 막대 재료: 지난 단계는 past, 지금 단계는 cur, 앞 단계는 up. 단계가 많으면 지금 단계가 든 넷만 그리고 나머지 수를 "+n"으로 */
function stepsOf(selection: Selection | null | undefined): {
  steps: Step[];
  more?: number;
} | null {
  if (!selection || selection.stages.length === 0) return null;
  const all = selection.stages.map<Step>((stage) => ({
    name: stage.name ?? '',
    state:
      stage.status === 'PASSED' || stage.status === 'FAILED'
        ? 'past'
        : stage.status === 'CURRENT'
          ? 'cur'
          : 'up',
  }));
  if (all.length <= STEPS_SHOWN) return { steps: all };
  const cur = Math.max(
    0,
    all.findIndex((step) => step.state === 'cur'),
  );
  const start = Math.min(Math.max(0, cur - 1), all.length - STEPS_SHOWN);
  return {
    steps: all.slice(start, start + STEPS_SHOWN),
    more: all.length - STEPS_SHOWN,
  };
}

/** 선발을 거친 참가 중 활동의 막대: 지난 단계를 모두 채우고 "활동"을 지금 단계로 둔다 */
function participatingSteps(selection: Selection | null | undefined) {
  if (!selection || selection.stages.length === 0) return null;
  return stepsOf({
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
  });
}

/** LIVE 알약(시안 .livep): 오늘 진행 중인 활동. 청록 채움 + 움직이는 막대 */
function LiveCapsule() {
  return (
    <span className="mt-1 inline-flex h-7 w-14 items-center justify-center gap-[5px] rounded-full bg-primary text-micro font-bold tracking-wider text-primary-foreground shadow-primary">
      <span aria-hidden className="flex h-3 items-end gap-0.5">
        {[5, 12, 8].map((h, i) => (
          <i
            key={i}
            className="w-[2.5px] origin-bottom rounded-[2px] bg-current animate-[ds-eq_1s_ease-in-out_infinite]"
            style={{ height: h, animationDelay: `${i * 0.2}s` }}
          />
        ))}
      </span>
      LIVE
    </span>
  );
}

/** 정보 줄 하나: 아이콘 + "D-3 · 발표"(남은 날 글은 청록 굵게) 또는 이름표와 값 */
type Line = {
  icon: IconName;
  label: string;
  value?: string;
  /** "D-3 · 발표" 꼴의 남은 날 글(14일 넘으면 날짜 꼴이라 청록이 아니다) */
  dday?: string;
};

function InfoLine({ line }: { line: Line }) {
  return (
    <MetaLine icon={line.icon} label={line.label}>
      <MetaLine.Icon />
      <span className="min-w-0 truncate">
        {line.dday ? (
          /^D-|후$|진행 중/.test(line.dday) ? (
            <DDay>{line.dday}</DDay>
          ) : (
            <MetaLine.Label>{line.dday}</MetaLine.Label>
          )
        ) : (
          <>
            <MetaLine.Label /> {line.value}
          </>
        )}
        {line.dday && line.value && ` ${line.value}`}
      </span>
    </MetaLine>
  );
}

/**
 * 내 활동 한 행(시안 ① 간결 행): 왼쪽 열(종류 · 64 썸네일 · 상태 · 오늘 진행 중이면 LIVE), 글 열(조직 줄 · 이름 · "D-n · 무엇" 줄 · 장소나 과제 줄),
 * 글 열 아래 진행 막대(선발 단계), 컨퍼런스는 오른쪽에 시간표 단추. 날짜는 늘 "D-n · 무엇"이고 14일 넘으면 날짜다(계약 02)
 */
function MyRow({
  mine,
  nowMin,
  live,
  selected,
  onSelect,
}: {
  mine: MyActivity;
  nowMin: number;
  live: boolean;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const router = useRouter();
  const program = mine.activity.program;
  const base = myRow(mine, nowMin);
  const timeline = useActivityTimeline(mine.activityId, undefined);
  const { todo } = useAssignmentTodo(
    mine.activityId,
    mine.status === 'PARTICIPATING' && program.mode !== 'EVENT',
  );
  const bar =
    mine.status === 'SELECTING'
      ? stepsOf(timeline.data?.selection)
      : mine.status === 'PARTICIPATING'
        ? participatingSteps(timeline.data?.selection)
        : null;
  const next = nextOf(mine, nowMin);
  const place = placeLine(mine.resolved.place);
  const due = todo && dueDday(todo.first, nowMin);
  const lines: Line[] = [];
  if (todo && due)
    lines.push({
      icon: 'check',
      label: '과제',
      dday: ddayLabel(due, '과제', todo.first.dueAt, nowMin),
    });
  else if (next && mine.next)
    lines.push({
      icon: 'calendar',
      label: next.label,
      dday: ddayLabel(next.dday, next.label, mine.next.at, nowMin),
      value: next.dday ? undefined : dateOf(mine.next.at, nowMin),
    });
  if (todo)
    lines.push({
      icon: 'check',
      label: '과제',
      value: `${todo.chapter ? `${todo.chapter} ` : ''}${
        todo.count > 1
          ? `${todo.count}개 중 ${todo.done}개를 냈어요`
          : todo.first.title
      }`,
    });
  else if (place) lines.push({ icon: 'place', label: '장소', value: place });
  const timetable =
    program.kind === 'CONFERENCE' &&
    program.mode === 'EVENT' &&
    mine.status !== 'SELECTING';
  const a: Activity = {
    ...base,
    metas: [],
    ...bar,
    timetable,
  };
  return (
    <ActivityRow
      a={a}
      selected={selected}
      onSelect={() => onSelect(mine.activityId)}
      onTimetable={() => {
        const href = timetableHref(mine.activityId);
        startNavigation(href);
        router.push(href);
      }}
    >
      <ItemMedia variant="stack">
        <KindText kind={a.kind} />
        <Thumbnail thumb={a.thumb} />
        {a.status && <StatusGlyph status={a.status} />}
        {live && <LiveCapsule />}
      </ItemMedia>
      <ActivityRow.Body>
        <div className="flex items-center gap-2.5">
          <div className="min-w-0 flex-1">
            <ActivityRow.Host />
            <ActivityRow.Title />
            <div className="mt-1 flex flex-col gap-[3px]">
              {lines.map((line, index) => (
                <InfoLine key={index} line={line} />
              ))}
            </div>
          </div>
          <ActivityRow.Timetable />
        </div>
        <ActivityRow.Track />
      </ActivityRow.Body>
    </ActivityRow>
  );
}

/**
 * 홈의 내 활동 본문(시안 ① 간결 행, 계약 02 "홈의 오늘과 내 활동"): 위에서부터 빠른 단추 · 오늘(today, 시간표 쪽이 그린다) ·
 * 지원 중(선발 중, 서버 순서) · 참가 중(참여 중 · 시작 전). 구분선으로 나눈 행이고 묶음 소제목은 없다(행의 상태 글리프가 구분한다).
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
  const todayCards = useTodayTimetable();
  const liveIds = new Set(
    (todayCards.data?.cards ?? [])
      .filter((card) => card.state === 'LIVE')
      .map((card) => card.block.activityId),
  );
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
    <section aria-labelledby="home-mine" className="mt-4 first:mt-0">
      <Text id="home-mine" variant="section" className="mb-2.5">
        내 활동
      </Text>
      {today && <div className="mb-2 flex flex-col gap-4">{today}</div>}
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
        <RowList>
          {rows.map((mine) => (
            <MyRow
              key={mine.activityId}
              mine={mine}
              nowMin={nowMin}
              live={liveIds.has(mine.activityId)}
              selected={mine.activityId === selectedId}
              onSelect={onSelect}
            />
          ))}
        </RowList>
      ) : (
        <EmptyState icon={CARDS_ICON}>
          {emptyText('아직 참여 중인 활동이 없어요')}
        </EmptyState>
      )}
    </section>
  );
}
