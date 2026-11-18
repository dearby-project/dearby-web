'use client';

import {
  ActivityRow,
  DDay,
  ItemMedia,
  MetaLine,
  StatusGlyph,
  Thumbnail,
  type Activity,
  type IconName,
  type Step,
} from '@dearby/design-system';
import { useRouter } from 'next/navigation';
import {
  dateOf,
  ddayLabel,
  isNearPhrase,
  placeLine,
  useActivityTimeline,
  type Selection,
} from '@/entities/activity';
import { dueDday } from '@/entities/assignment';
import {
  myRow,
  nextOf,
  stageQuestionOf,
  type MyActivity,
} from '@/entities/participation';
import { KindText } from '@/entities/program';
import { useAssignmentTodo } from '@/features/assignments';
import { StageQuestionBox } from '@/features/record-stages';
import { timetableHref } from '@/features/timetable';
import { startNavigation } from '@/shared/lib';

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
          isNearPhrase(line.dday) ? (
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
export function MyActivityRow({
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
  // 호스트에게 낸 참여 확인 요청(AWAITING_CONFIRMATION)은 선발 단계에 서지 않아 진행 막대가 없다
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
  // 지난 활동 추가: 호스트가 연 활동에 "참여했어요"를 눌러 호스트의 확인을 기다리는 중(AWAITING_CONFIRMATION). 거절되면 끝남이고 그렇다고 적는다
  if (mine.status === 'AWAITING_CONFIRMATION')
    lines.push({ icon: 'clock', label: '확인 기다리는 중' });
  else if (mine.confirmationRequest && mine.approvalStatus === 'REJECTED')
    lines.push({ icon: 'clock', label: '호스트가 확인하지 않았어요' });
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
  // 수료(V61): 본인이 남긴 수료는 그렇다고 적는다. 수료가 아니어도 "참여했어요"로 남긴 참가 확정은 본인이 기록함
  if (mine.completion)
    lines.push({
      icon: 'check',
      label: '수료',
      ...(mine.completion.recordedBy === 'SELF' && { value: '본인이 기록함' }),
    });
  else if (mine.attendedAt && !mine.confirmationRequest)
    lines.push({ icon: 'check', label: '참여', value: '본인이 기록함' });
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
  const question = stageQuestionOf(mine, nowMin);
  const row = (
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
  if (!question) return row;
  return (
    <div>
      {row}
      {/* 선발 결과 질문(시안 ㉖-b): 행 아래 글 시작선에 맞춰(왼쪽 열 64 + 열 사이 14) 모달 없이 놓는다 */}
      <div className="-mt-1.5 pb-4 pl-[78px]">
        <StageQuestionBox activityId={mine.activityId} question={question} />
      </div>
    </div>
  );
}
