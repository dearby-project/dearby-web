'use client';

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Icon,
  ItemGroup,
  ListRow,
  Skeleton,
  Svg,
  Text,
} from '@dearby/design-system';
import type { ActivityRecord } from '@/entities/activity';
import type { Chapter } from '@/entities/assignment';
import { dateText } from '@/entities/timetable';
import {
  ConfirmDialog,
  LoadError,
  LoadingRegion,
  MORE_ICON,
} from '@/shared/ui';
import { useManageAssignments } from '../model/manage';
import {
  AssignmentFormSheet,
  ChapterSheet,
  SubmissionsSheet,
} from './ManageSheets';

/** 챕터와 과제 화면의 자리 */
export function ManageAssignmentsSkeleton() {
  return (
    <div className="flex flex-col gap-4 pt-2">
      <Skeleton className="h-6 w-1/3" />
      <Skeleton className="h-[120px] w-full rounded-xl" />
      <Skeleton className="h-6 w-1/3" />
      <Skeleton className="h-[120px] w-full rounded-xl" />
    </div>
  );
}

const periodText = (chapter: Chapter) =>
  chapter.period.from
    ? `${dateText(chapter.period.from.date)}${
        chapter.period.to && chapter.period.to.date !== chapter.period.from.date
          ? ` ~ ${dateText(chapter.period.to.date)}`
          : ''
      }`
    : '날짜 없음';

/**
 * 호스트의 챕터와 과제(/open/activities/{id}/assignments): 챕터 묶음(이름 · 기간 · 일정 n개 · 과제 n개, ⋯로 순서, 누르면 챕터 시트, "챕터 추가")과
 * 과제 묶음(마감 순, "낸 사람 3 / 10 · 늦게 1", 누르면 제출 현황, "과제 추가"). 과제는 앱에서 신청받는 활동에만 있다
 */
export function ManageAssignmentsScreen({
  activity,
}: {
  activity: ActivityRecord;
}) {
  const manage = useManageAssignments(activity);
  const { chapters, assignments } = manage;
  return (
    <LoadingRegion loading={manage.loading}>
      {manage.failed ? (
        <LoadError message="챕터를 불러오지 못했어요" onRetry={manage.retry} />
      ) : manage.loading ? (
        <ManageAssignmentsSkeleton />
      ) : (
        <div className="flex flex-col gap-6 pt-2">
          <section
            aria-labelledby="manage-chapters"
            className="flex flex-col gap-2"
          >
            <Text id="manage-chapters" variant="section">
              챕터
            </Text>
            <Text as="p" variant="caption" tone="muted">
              일정과 과제를 주차나 과정으로 묶어요. 기간은 묶은 일정과 과제로
              정해져요
            </Text>
            <ItemGroup>
              {chapters.map((chapter, index) => (
                <ListRow
                  key={chapter.id}
                  title={chapter.name}
                  subtitle={`${periodText(chapter)} · 일정 ${chapter.scheduleIds.length}개 · 과제 ${chapter.assignmentIds.length}개`}
                  onClick={
                    manage.canChapters
                      ? () => manage.editChapter(chapter)
                      : undefined
                  }
                  action={
                    manage.canChapters &&
                    chapters.length > 1 && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type="button"
                            variant="plain"
                            size="icon-sm"
                            aria-label={`${chapter.name} 순서 바꾸기`}
                          >
                            <Svg src={MORE_ICON} />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            disabled={index === 0 || manage.savingChapters}
                            onSelect={() => manage.moveChapter(chapter.id, -1)}
                          >
                            위로 옮기기
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            disabled={
                              index === chapters.length - 1 ||
                              manage.savingChapters
                            }
                            onSelect={() => manage.moveChapter(chapter.id, 1)}
                          >
                            아래로 옮기기
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )
                  }
                />
              ))}
              {manage.canChapters && chapters.length < 50 && (
                <ListRow
                  add
                  icon="addCircle"
                  title="챕터 추가"
                  onClick={manage.addChapter}
                />
              )}
            </ItemGroup>
          </section>

          {manage.appJoin && (
            <section
              aria-labelledby="manage-assignments"
              className="flex flex-col gap-2"
            >
              <Text id="manage-assignments" variant="section">
                과제
              </Text>
              <Text as="p" variant="caption" tone="muted">
                확정된 참가자가 링크와 메모로 내요. 낸 것은 호스트만 봐요
              </Text>
              {manage.assignmentsLoading ? (
                <Skeleton className="h-[120px] w-full rounded-xl" />
              ) : (
                <ItemGroup>
                  {assignments.map((assignment) => (
                    <ListRow
                      key={assignment.id}
                      title={assignment.title}
                      subtitle={[
                        `${dateText(assignment.dueAt.date)} ${assignment.dueAt.time ?? '23:59'} 마감`,
                        chapters.find(
                          (chapter) => chapter.id === assignment.chapterId,
                        )?.name,
                        assignment.counts &&
                          `낸 사람 ${assignment.counts.submitted + assignment.counts.late} / ${assignment.counts.targets}${assignment.counts.late > 0 ? ` · 늦게 ${assignment.counts.late}` : ''}`,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                      trailing={<Icon name="chevronRight" className="size-4" />}
                      onClick={() => manage.view(assignment)}
                    />
                  ))}
                  {manage.canAssignments && (
                    <ListRow
                      add
                      icon="addCircle"
                      title="과제 추가"
                      onClick={() => manage.addAssignment()}
                    />
                  )}
                </ItemGroup>
              )}
            </section>
          )}
        </div>
      )}
      <ChapterSheet manage={manage} activity={activity} />
      <AssignmentFormSheet manage={manage} activity={activity} />
      <SubmissionsSheet manage={manage} />
      <ConfirmDialog
        open={manage.deleting !== undefined}
        onOpenChange={manage.setDeleting}
        title="과제를 지울까요"
        message="참가자가 낸 것도 함께 지워져요"
        action="지우기"
        variant="destructive-fill"
        pending={manage.removing}
        error={manage.removeError}
        onConfirm={manage.confirmDelete}
      />
    </LoadingRegion>
  );
}
