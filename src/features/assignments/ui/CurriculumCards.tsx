'use client';

import { Badge, Card, CardTitle, cn, Icon, Text } from '@dearby/design-system';
import {
  ddayLabel,
  minuteAt,
  type ActivityRecord,
  type Schedule,
} from '@/entities/activity';
import {
  chapterPhase,
  dueDday,
  groupByDue,
  isDone,
  STATUS_TEXT,
  type Assignment,
  type Chapter,
} from '@/entities/assignment';
import { dateText } from '@/entities/timetable';
import type { Curriculum } from '../model/curriculum';
import { AssignmentSheet } from './AssignmentSheet';

/** "12월 22일 (화) 23:30" */
const momentText = (moment: { date: string; time: string | null }) =>
  `${dateText(moment.date)}${moment.time ? ` ${moment.time}` : ''}`;

/** 일정 줄의 날짜 글: "12월 16일 (수) 22:00 ~ 23:00" */
function scheduleWhen(schedule: Schedule) {
  if (!schedule.from) return schedule.dateLabel ?? '';
  const end =
    schedule.to &&
    (schedule.to.date === schedule.from.date
      ? (schedule.to.time ?? '')
      : momentText(schedule.to));
  return `${momentText(schedule.from)}${end ? ` ~ ${end}` : ''}`;
}

/** 과제 줄 오른쪽: 낸 것은 "냈어요 ✓" · "늦게 냈어요", 낼 수 있으면 "내기 ›", 못 냈으면 "내지 않았어요" */
function StatusMark({ assignment }: { assignment: Assignment }) {
  if (isDone(assignment))
    return (
      <Text
        as="span"
        variant="caption"
        weight="semibold"
        className="inline-flex items-center gap-0.5 text-accent-foreground"
      >
        <Icon name="check" className="size-4" />
        {STATUS_TEXT[assignment.status ?? 'SUBMITTED']}
      </Text>
    );
  if (assignment.status === 'MISSED')
    return (
      <Text as="span" variant="caption" tone="muted">
        {STATUS_TEXT.MISSED}
      </Text>
    );
  return (
    <Text
      as="span"
      variant="caption"
      weight="semibold"
      className="inline-flex items-center text-muted-foreground"
    >
      내기
      <Icon name="chevronRight" className="size-4" />
    </Text>
  );
}

/** 마감이 같은 과제 덩어리: "과제 n개 마감"(하나면 그 제목) · 마감과 남은 날, 아래 과제 줄 */
function DueGroup({
  group,
  curriculum,
}: {
  group: { due: { date: string; time: string | null }; items: Assignment[] };
  curriculum: Curriculum;
}) {
  const dday = dueDday(group.items[0], curriculum.nowMin);
  const past = minuteAt(group.due, 'end') < curriculum.nowMin;
  return (
    <li className="flex flex-col gap-1.5">
      <div>
        <Text as="p" variant="innerTitle">
          {group.items.length > 1
            ? `과제 ${group.items.length}개 마감`
            : '과제 마감'}
        </Text>
        <Text as="p" variant="caption" tone="muted">
          {momentText(group.due)}
          {dday && !past && (
            <Badge size="sm" className="ml-1.5 align-[1px]">
              {ddayLabel(dday, '마감', group.due, curriculum.nowMin)}
            </Badge>
          )}
        </Text>
      </div>
      <ul className="flex flex-col">
        {group.items.map((assignment) => (
          <li key={assignment.id}>
            <button
              type="button"
              onClick={() => curriculum.open(assignment)}
              className="-mx-2 flex w-[calc(100%+16px)] items-center gap-3 rounded-lg px-2 py-2 text-left outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Text as="span" variant="body" className="min-w-0 flex-1">
                {assignment.title}
              </Text>
              <StatusMark assignment={assignment} />
            </button>
          </li>
        ))}
      </ul>
    </li>
  );
}

/** 챕터 안: 일정 줄(지난 것은 흐리게)과 과제 덩어리 */
function ChapterBody({
  schedules,
  assignments,
  curriculum,
}: {
  schedules: Schedule[];
  assignments: Assignment[];
  curriculum: Curriculum;
}) {
  return (
    <ul className="ml-[7px] flex flex-col gap-3 border-l-2 border-accent pb-1 pl-5 pt-1">
      {schedules.map((schedule) => {
        const past =
          (schedule.to ?? schedule.from)
            ? minuteAt((schedule.to ?? schedule.from)!, 'end') <
              curriculum.nowMin
            : false;
        return (
          <li key={schedule.id} className={past ? 'opacity-55' : undefined}>
            <Text as="p" variant="innerTitle">
              {schedule.title}
            </Text>
            <Text as="p" variant="caption" tone="muted">
              {scheduleWhen(schedule)}
              {past ? ' · 끝났어요' : ''}
            </Text>
          </li>
        );
      })}
      {groupByDue(assignments).map((group) => (
        <DueGroup
          key={`${group.due.date}-${group.due.time}`}
          group={group}
          curriculum={curriculum}
        />
      ))}
    </ul>
  );
}

/** 접힌 챕터의 한 줄: 지난 챕터는 결과("과제 4개 냈어요"), 앞으로 올 챕터는 첫 날짜 */
function chapterSummary(
  chapter: Chapter,
  assignments: Assignment[],
  nowMin: number,
) {
  const phase = chapterPhase(chapter, nowMin);
  if (phase === 'past')
    return assignments.length > 0
      ? `과제 ${assignments.filter(isDone).length}개 냈어요`
      : '끝났어요';
  if (phase === 'future' && chapter.period.from)
    return dateText(chapter.period.from.date);
  return '';
}

/**
 * 활동 상세의 "지금 할 일"과 "커리큘럼"(계약 02 "챕터와 과제"): 챕터마다 접고 펼치는 묶음(처음엔 지금의 챕터만 펼침, 하나를 펼쳐도 다른 것은
 * 닫히지 않는다). 챕터 안은 일정과 마감이 같은 과제 덩어리. 과제는 확정된 참가자에게만 보이고 누르면 과제 시트.
 * 챕터가 없으면 과제 덩어리만. 챕터도 과제도 없으면 그리지 않는다
 */
export function CurriculumCards({
  activity,
  curriculum,
}: {
  activity: ActivityRecord;
  curriculum: Curriculum;
}) {
  const { chapters, assignments, todo, nowMin } = curriculum;
  if (chapters.length === 0 && assignments.length === 0) return null;
  const schedulesOf = (chapter: Chapter) =>
    activity.schedules.filter((schedule) =>
      chapter.scheduleIds.includes(schedule.id),
    );
  const assignmentsOf = (chapterId: string | null) =>
    assignments.filter((assignment) => assignment.chapterId === chapterId);
  const loose = assignmentsOf(null);
  return (
    <>
      {todo && (
        <Card className="mt-4">
          <CardTitle>지금 할 일</CardTitle>
          <button
            type="button"
            onClick={() => curriculum.open(todo.first)}
            className="-mx-2 flex w-[calc(100%+16px)] items-center gap-3 rounded-lg px-2 py-1 text-left outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="min-w-0 flex-1">
              <Text as="span" variant="innerTitle" className="block">
                {todo.chapter ? `${todo.chapter} ` : ''}
                {todo.count > 1
                  ? `과제 ${todo.count}개 중 ${todo.done}개를 냈어요`
                  : todo.first.title}
              </Text>
              <Text as="span" variant="caption" tone="muted" className="block">
                {momentText(todo.first.dueAt)} 마감
                {dueDday(todo.first, nowMin) && (
                  <Badge size="sm" className="ml-1.5 align-[1px]">
                    {ddayLabel(
                      dueDday(todo.first, nowMin),
                      '과제',
                      todo.first.dueAt,
                      nowMin,
                    )}
                  </Badge>
                )}
              </Text>
            </span>
            <Icon
              name="chevronRight"
              className="size-5 text-muted-foreground"
            />
          </button>
        </Card>
      )}
      <Card className="mt-4">
        <CardTitle>{chapters.length > 0 ? '커리큘럼' : '과제'}</CardTitle>
        <ul className="flex flex-col gap-1">
          {chapters.map((chapter) => {
            const expanded = curriculum.isExpanded(chapter.id);
            const mine = assignmentsOf(chapter.id);
            const summary = chapterSummary(chapter, mine, nowMin);
            const phase = chapterPhase(chapter, nowMin);
            const bodyId = `chapter-${chapter.id}`;
            return (
              <li key={chapter.id}>
                <button
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={bodyId}
                  onClick={() => curriculum.toggle(chapter.id)}
                  className="-mx-2 flex w-[calc(100%+16px)] items-center gap-2.5 rounded-lg px-2 py-2 text-left outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span
                    aria-hidden
                    className="size-4 shrink-0 rounded-full border-4 border-accent bg-primary"
                  />
                  <Badge
                    variant="mint"
                    className="max-w-[60%] truncate text-caption"
                  >
                    {chapter.name}
                  </Badge>
                  {phase === 'now' && (
                    <Badge variant="outline" size="sm">
                      지금
                    </Badge>
                  )}
                  <Text
                    as="span"
                    variant="caption"
                    tone="muted"
                    className="min-w-0 flex-1 truncate"
                  >
                    {expanded ? '' : summary}
                  </Text>
                  <Icon
                    name="chevronDown"
                    className={cn(
                      'size-5 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none',
                      expanded && 'rotate-180',
                    )}
                  />
                </button>
                {expanded && (
                  <div id={bodyId} className="pb-2 pt-1">
                    <ChapterBody
                      schedules={schedulesOf(chapter)}
                      assignments={mine}
                      curriculum={curriculum}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {loose.length > 0 && (
          <div className={chapters.length > 0 ? 'mt-3' : undefined}>
            {chapters.length > 0 && (
              <Text as="p" variant="caption" tone="muted" className="mb-2">
                챕터 밖의 과제
              </Text>
            )}
            <ul className="flex flex-col gap-3">
              {groupByDue(loose).map((group) => (
                <DueGroup
                  key={`${group.due.date}-${group.due.time}`}
                  group={group}
                  curriculum={curriculum}
                />
              ))}
            </ul>
          </div>
        )}
      </Card>
      <AssignmentSheet
        chapter={
          chapters.find(
            (chapter) => chapter.id === curriculum.opened?.chapterId,
          )?.name
        }
        siblings={assignmentsOf(curriculum.opened?.chapterId ?? null).filter(
          (item) => item.id !== curriculum.opened?.id,
        )}
        curriculum={curriculum}
      />
    </>
  );
}
