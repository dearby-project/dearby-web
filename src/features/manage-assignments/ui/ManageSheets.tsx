'use client';

import { useState } from 'react';
import {
  Avatar,
  Button,
  Checkbox,
  Field,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  Input,
  ItemGroup,
  ListRow,
  Segmented,
  Sheet,
  Skeleton,
  Switch,
  Text,
  Textarea,
} from '@dearby/design-system';
import type { ActivityRecord, Schedule } from '@/entities/activity';
import {
  STATUS_TEXT,
  useSubmissions,
  type SubmissionStatus,
} from '@/entities/assignment';
import { dateText } from '@/entities/timetable';
import { AdaptiveSheetContent, NativeSelect } from '@/shared/ui';
import { formProblem, type AssignmentForm } from '../lib/form';
import type { ManageAssignments } from '../model/manage';

const scheduleText = (schedule: Schedule) =>
  schedule.from
    ? `${dateText(schedule.from.date)}${schedule.from.time ? ` ${schedule.from.time}` : ''}`
    : (schedule.dateLabel ?? '날짜 없음');

/** 챕터 시트: 이름(50자) · 묶을 일정(다른 챕터의 일정을 고르면 이 챕터로 옮긴다) → 저장, 받은 챕터는 아래 "챕터 삭제"(일정과 과제는 남는다) */
export function ChapterSheet({
  manage,
  activity,
}: {
  manage: ManageAssignments;
  activity: ActivityRecord;
}) {
  const editing = manage.chapterEditing;
  return (
    <Sheet
      open={editing !== null}
      onOpenChange={(open) => !open && manage.closeChapter()}
    >
      <AdaptiveSheetContent
        title={editing?.chapter ? '챕터' : '챕터 추가'}
        size="large"
      >
        {editing && (
          <ChapterForm
            key={editing.chapter?.id ?? 'new'}
            manage={manage}
            activity={activity}
          />
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}

function ChapterForm({
  manage,
  activity,
}: {
  manage: ManageAssignments;
  activity: ActivityRecord;
}) {
  const chapter = manage.chapterEditing?.chapter ?? null;
  const [name, setName] = useState(chapter?.name ?? '');
  const [picked, setPicked] = useState<string[]>(chapter?.scheduleIds ?? []);
  const [tried, setTried] = useState(false);
  const owner = (scheduleId: string) =>
    manage.chapters.find(
      (item) =>
        item.id !== chapter?.id && item.scheduleIds.includes(scheduleId),
    )?.name;
  const problem = name.trim() ? undefined : '챕터 이름을 넣어 주세요';
  return (
    <form
      className="flex flex-col gap-4 pb-1 pt-2"
      onSubmit={(event) => {
        event.preventDefault();
        setTried(true);
        if (!problem) manage.saveChapter(name.trim(), picked);
      }}
    >
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="chapter-name">이름</FieldLabel>
          <Input
            id="chapter-name"
            value={name}
            maxLength={50}
            placeholder="예: 1주차 · 연결과 커넥션 풀"
            autoComplete="off"
            onChange={(event) => setName(event.target.value)}
          />
        </Field>
      </FieldGroup>
      {activity.schedules.length > 0 && (
        <FieldSet className="min-w-0">
          <FieldLegend>묶을 일정</FieldLegend>
          <ItemGroup>
            {activity.schedules.map((schedule) => {
              const other = owner(schedule.id);
              const checked = picked.includes(schedule.id);
              return (
                <ListRow
                  key={schedule.id}
                  title={schedule.title}
                  subtitle={`${scheduleText(schedule)}${other && !checked ? ` · ${other}` : ''}`}
                  trailing={
                    <Checkbox
                      className="size-6"
                      aria-label={`${schedule.title} 묶기`}
                      checked={checked}
                      onCheckedChange={(on) =>
                        setPicked(
                          on
                            ? [...picked, schedule.id]
                            : picked.filter((id) => id !== schedule.id),
                        )
                      }
                    />
                  }
                />
              );
            })}
          </ItemGroup>
          <Text as="p" variant="caption" tone="muted">
            일정은 챕터 하나에만 들어가요. 다른 챕터의 일정을 고르면 이 챕터로
            옮겨요
          </Text>
        </FieldSet>
      )}
      {tried && problem && (
        <Text variant="caption" tone="destructive" role="alert">
          {problem}
        </Text>
      )}
      <Button
        type="submit"
        size="lg"
        block
        disabled={manage.savingChapters}
        aria-busy={manage.savingChapters || undefined}
      >
        저장
      </Button>
      {chapter && (
        <Button
          type="button"
          variant="plain"
          className="text-destructive"
          disabled={manage.savingChapters}
          onClick={() => manage.removeChapter(chapter.id)}
        >
          챕터 삭제
        </Button>
      )}
    </form>
  );
}

/**
 * 과제 시트(만들기 · 고치기): 제목 · 할 일 · 내는 방법 → 열리는 때(선택) · 마감(시각을 비우면 23:59) · 늦은 제출 받기 → 챕터 · 대상 트랙(비우면 모두).
 * 만들거나 마감을 바꾸면 서버가 대상에게 알린다
 */
export function AssignmentFormSheet({
  manage,
  activity,
}: {
  manage: ManageAssignments;
  activity: ActivityRecord;
}) {
  const editing = manage.formEditing;
  return (
    <Sheet
      open={editing !== null}
      onOpenChange={(open) => !open && manage.closeForm()}
    >
      <AdaptiveSheetContent
        title={editing?.id ? '과제 고치기' : '과제 추가'}
        size="large"
      >
        {editing && (
          <AssignmentFormBody
            key={editing.id ?? 'new'}
            initial={editing.form}
            isNew={!editing.id}
            manage={manage}
            activity={activity}
          />
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}

function AssignmentFormBody({
  initial,
  isNew,
  manage,
  activity,
}: {
  initial: AssignmentForm;
  isNew: boolean;
  manage: ManageAssignments;
  activity: ActivityRecord;
}) {
  const [form, setForm] = useState(initial);
  const [tried, setTried] = useState(false);
  const set = (patch: Partial<AssignmentForm>) =>
    setForm((current) => ({ ...current, ...patch }));
  const problem = formProblem(form);
  // 과제의 대상은 참가자가 속하는 구분(지원할 때 고름 · 호스트가 배정)의 트랙만. 골라 담기(PICK) 구분은 서버가 400이라 빼고 보인다
  const groups = activity.trackGroups.filter(
    (group) => group.tracks.length > 0 && (group.mode ?? 'APPLY') !== 'PICK',
  );
  return (
    <form
      noValidate
      className="flex flex-col gap-4 pb-1 pt-2"
      onSubmit={(event) => {
        event.preventDefault();
        setTried(true);
        if (!problem) manage.saveAssignment(form);
      }}
    >
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="assignment-title">제목</FieldLabel>
          <Input
            id="assignment-title"
            value={form.title}
            maxLength={100}
            autoComplete="off"
            onChange={(event) => set({ title: event.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="assignment-description">할 일</FieldLabel>
          <Textarea
            id="assignment-description"
            value={form.description}
            maxLength={5000}
            placeholder="선택"
            className="min-h-[96px]"
            onChange={(event) => set({ description: event.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="assignment-how">내는 방법</FieldLabel>
          <Input
            id="assignment-how"
            value={form.howToSubmit}
            maxLength={500}
            placeholder="예: 저장소의 PR 주소를 내 주세요"
            autoComplete="off"
            onChange={(event) => set({ howToSubmit: event.target.value })}
          />
        </Field>
      </FieldGroup>

      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="assignment-opens">열리는 때</FieldLabel>
          <span className="flex gap-2">
            <Input
              id="assignment-opens"
              type="date"
              className="min-w-0 flex-[3]"
              value={form.opensDate}
              onChange={(event) => set({ opensDate: event.target.value })}
            />
            <Input
              type="time"
              aria-label="열리는 시각"
              className="min-w-0 flex-[2]"
              disabled={!form.opensDate}
              value={form.opensTime}
              onChange={(event) => set({ opensTime: event.target.value })}
            />
          </span>
        </Field>
        <Field>
          <FieldLabel htmlFor="assignment-due">마감</FieldLabel>
          <span className="flex gap-2">
            <Input
              id="assignment-due"
              type="date"
              className="min-w-0 flex-[3]"
              value={form.dueDate}
              onChange={(event) => set({ dueDate: event.target.value })}
            />
            <Input
              type="time"
              aria-label="마감 시각"
              className="min-w-0 flex-[2]"
              value={form.dueTime}
              onChange={(event) => set({ dueTime: event.target.value })}
            />
          </span>
        </Field>
        <Field orientation="horizontal">
          <FieldLabel htmlFor="assignment-late">늦은 제출 받기</FieldLabel>
          <Switch
            id="assignment-late"
            checked={form.acceptLate}
            onCheckedChange={(acceptLate) => set({ acceptLate })}
          />
        </Field>
      </FieldGroup>
      <Text as="p" variant="caption" tone="muted" className="-mt-2">
        열리는 때를 비우면 바로 낼 수 있어요. 마감 시각을 비우면 그날 23:59예요
      </Text>

      <FieldGroup>
        <Field orientation="horizontal">
          <FieldLabel htmlFor="assignment-chapter">챕터</FieldLabel>
          <NativeSelect
            id="assignment-chapter"
            value={form.chapterId}
            onChange={(event) => set({ chapterId: event.target.value })}
          >
            <option value="">없음</option>
            {manage.chapters.map((chapter) => (
              <option key={chapter.id} value={chapter.id}>
                {chapter.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </FieldGroup>

      {groups.length > 0 && (
        <FieldSet className="min-w-0">
          <FieldLegend>대상 트랙</FieldLegend>
          <ItemGroup>
            {groups.flatMap((group) =>
              group.tracks.map((track) => (
                <ListRow
                  key={track.id}
                  title={track.name}
                  subtitle={group.name}
                  trailing={
                    <Checkbox
                      className="size-6"
                      aria-label={`${group.name} ${track.name}`}
                      checked={form.trackIds.includes(track.id)}
                      onCheckedChange={(on) =>
                        set({
                          trackIds: on
                            ? [...form.trackIds, track.id]
                            : form.trackIds.filter((id) => id !== track.id),
                        })
                      }
                    />
                  }
                />
              )),
            )}
          </ItemGroup>
          <Text as="p" variant="caption" tone="muted">
            고르지 않으면 확정된 참가자 모두에게 내요
          </Text>
        </FieldSet>
      )}

      {((tried && problem) || manage.saveError) && (
        <Text variant="caption" tone="destructive" role="alert">
          {(tried && problem) || manage.saveError}
        </Text>
      )}
      <Button
        type="submit"
        size="lg"
        block
        disabled={manage.saving}
        aria-busy={manage.saving || undefined}
      >
        {isNew ? '과제 내기' : '저장'}
      </Button>
      {isNew && (
        <Text
          as="p"
          variant="caption"
          tone="muted"
          className="-mt-2 text-center"
        >
          내면 대상 참가자에게 알려요
        </Text>
      )}
    </form>
  );
}

const TABS: SubmissionStatus[] = ['SUBMITTED', 'LATE', 'NOT_SUBMITTED'];

/**
 * 제출 현황 시트(호스트): 냈어요 | 늦게 냈어요 | 안 냄(아직 안 냄 · 내지 않았어요) 전환과 사람마다 낸 링크 · 메모, 아래 "고치기" · "지우기".
 * 점수와 의견은 없다(D-52)
 */
export function SubmissionsSheet({ manage }: { manage: ManageAssignments }) {
  const assignment = manage.viewing;
  const { data, isPending, isError } = useSubmissions(assignment?.id ?? null);
  const [tab, setTab] = useState<SubmissionStatus>('SUBMITTED');
  const rows = (data?.items ?? []).filter((row) =>
    tab === 'NOT_SUBMITTED'
      ? row.status === 'NOT_SUBMITTED' || row.status === 'MISSED'
      : row.status === tab,
  );
  const count = (status: SubmissionStatus) =>
    (data?.items ?? []).filter((row) =>
      status === 'NOT_SUBMITTED'
        ? row.status === 'NOT_SUBMITTED' || row.status === 'MISSED'
        : row.status === status,
    ).length;
  return (
    <Sheet
      open={assignment !== undefined}
      onOpenChange={(open) => !open && manage.closeView()}
    >
      <AdaptiveSheetContent title={assignment?.title ?? ''} size="large">
        {assignment && (
          <div className="flex flex-col gap-4 pb-1 pt-1">
            <Text as="p" variant="caption" tone="muted">
              마감 {dateText(assignment.dueAt.date)}{' '}
              {assignment.dueAt.time ?? '23:59'}
              {assignment.acceptLate ? ' · 늦은 제출 받음' : ''}
            </Text>
            <Segmented
              label="제출 현황"
              items={TABS}
              value={tab}
              onChange={setTab}
              labels={{
                SUBMITTED: `냈어요 ${count('SUBMITTED')}`,
                LATE: `늦게 ${count('LATE')}`,
                NOT_SUBMITTED: `안 냄 ${count('NOT_SUBMITTED')}`,
              }}
            />
            {isPending ? (
              <Skeleton className="h-[120px] w-full rounded-xl" />
            ) : isError ? (
              <Text as="p" variant="caption" tone="muted" role="alert">
                제출 현황을 불러오지 못했어요
              </Text>
            ) : rows.length === 0 ? (
              <Text
                as="p"
                variant="body"
                tone="muted"
                className="py-6 text-center"
              >
                {tab === 'NOT_SUBMITTED' ? '모두 냈어요' : '아직 없어요'}
              </Text>
            ) : (
              <ul className="flex flex-col gap-3">
                {rows.map((row) => (
                  <li key={row.userId} className="flex gap-3">
                    <Avatar
                      size="sm"
                      src={row.imageUrl ?? undefined}
                      fallback={(row.name ?? row.handle ?? '?').slice(0, 1)}
                    />
                    <div className="min-w-0 flex-1">
                      <Text as="p" variant="innerTitle">
                        {row.name ?? row.handle ?? '이름 없음'}
                        <Text as="span" variant="caption" tone="muted">
                          {' '}
                          {STATUS_TEXT[row.status]}
                        </Text>
                      </Text>
                      {row.submission?.links.map((link) => (
                        <a
                          key={link}
                          href={link}
                          target="_blank"
                          rel="noreferrer"
                          className="block break-all text-caption font-semibold text-primary"
                        >
                          {link}
                          <span className="sr-only">, 새 창</span>
                        </a>
                      ))}
                      {row.submission?.memo && (
                        <Text
                          as="p"
                          variant="caption"
                          className="whitespace-pre-line"
                        >
                          {row.submission.memo}
                        </Text>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                size="lg"
                icon="trash"
                aria-label="과제 지우기"
                className="text-destructive"
                onClick={() => manage.askDelete(assignment)}
              />
              <Button
                type="button"
                size="lg"
                className="flex-1"
                onClick={() => manage.editAssignment(assignment)}
              >
                고치기
              </Button>
            </div>
          </div>
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}
