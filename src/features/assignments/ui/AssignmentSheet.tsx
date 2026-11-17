'use client';

import { useState } from 'react';
import {
  Badge,
  Button,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  Sheet,
  Text,
  Textarea,
} from '@dearby/design-system';
import { ddayLabel } from '@/entities/activity';
import {
  canSubmit,
  dueDday,
  STATUS_TEXT,
  type Assignment,
} from '@/entities/assignment';
import { dateText } from '@/entities/timetable';
import { AdaptiveSheetContent, ConfirmDialog } from '@/shared/ui';
import type { Curriculum } from '../model/curriculum';

const MAX_LINKS = 3;

const momentText = (moment: { date: string; time: string | null }) =>
  `${dateText(moment.date)}${moment.time ? ` ${moment.time}` : ''}`;

const isHttps = (text: string) => {
  try {
    return new URL(text.trim()).protocol === 'https:';
  } catch {
    return false;
  }
};

/** 제출 칸의 문제(아래 한 줄). 없으면 undefined */
function formProblem(links: string[], memo: string) {
  const filled = links.map((link) => link.trim()).filter(Boolean);
  if (filled.length === 0 && !memo.trim()) return '링크나 메모를 넣어 주세요';
  if (filled.some((link) => !isHttps(link) || link.length > 500))
    return 'https로 시작하는 주소를 넣어 주세요';
  if (memo.length > 500) return '메모는 500자까지 쓸 수 있어요';
  return undefined;
}

/**
 * 과제 시트(시안 Assignment): 챕터 · 상태 · 남은 날, 마감과 기간(열리는 때 ~ 마감), 할 일, 제출(내는 방법 안내 · 링크 3개까지(https) · 메모 500자,
 * "과제 내기" · "다시 내기", 낸 것이 있으면 "거두기"), 같은 챕터의 다른 과제와 상태. 마감 뒤에는(늦은 제출을 받지 않으면) 낸 것만 읽는다.
 * 늦은 제출을 받는 과제는 마감 뒤에 "늦게 냄"으로 남는다고 알린다
 */
export function AssignmentSheet({
  curriculum,
  chapter,
  siblings,
}: {
  curriculum: Curriculum;
  chapter?: string;
  siblings: Assignment[];
}) {
  const assignment = curriculum.opened;
  return (
    <Sheet
      open={assignment !== undefined}
      onOpenChange={(open) => !open && curriculum.close()}
    >
      <AdaptiveSheetContent title={assignment?.title ?? ''} size="large">
        {assignment && (
          <AssignmentBody
            // 다른 과제로 바꾸거나 다시 내면 낸 것에서 새로 시작한다
            key={`${assignment.id}:${assignment.submission?.submittedAt ?? ''}`}
            assignment={assignment}
            chapter={chapter}
            siblings={siblings}
            curriculum={curriculum}
          />
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}

function AssignmentBody({
  assignment,
  chapter,
  siblings,
  curriculum,
}: {
  assignment: Assignment;
  chapter?: string;
  siblings: Assignment[];
  curriculum: Curriculum;
}) {
  const { nowMin } = curriculum;
  const [links, setLinks] = useState<string[]>(() => {
    const saved = assignment.submission?.links ?? [];
    return saved.length > 0 ? saved : [''];
  });
  const [memo, setMemo] = useState(assignment.submission?.memo ?? '');
  const [tried, setTried] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const open = canSubmit(assignment, nowMin);
  const notYet =
    assignment.opensAt !== null &&
    !open &&
    assignment.status === 'NOT_SUBMITTED';
  const dday = dueDday(assignment, nowMin);
  const problem = formProblem(links, memo);
  const late =
    open &&
    assignment.acceptLate &&
    dday === '' &&
    assignment.status !== 'SUBMITTED';
  return (
    <div className="flex flex-col gap-4 pb-1 pt-1">
      <div className="flex flex-wrap items-center gap-1.5">
        {chapter && (
          <Text as="span" variant="caption" tone="muted" className="mr-1">
            {chapter}
          </Text>
        )}
        <Badge
          variant={assignment.status === 'MISSED' ? 'destructive' : 'outline'}
          size="sm"
        >
          {STATUS_TEXT[assignment.status ?? 'NOT_SUBMITTED']}
        </Badge>
        {dday && (
          <Badge size="sm">
            {ddayLabel(dday, '마감', assignment.dueAt, nowMin)}
          </Badge>
        )}
      </div>
      <div className="flex flex-col gap-0.5">
        <Text as="p" variant="body">
          <Text as="span" variant="body" weight="semibold">
            마감{' '}
          </Text>
          {momentText(assignment.dueAt)}
          {assignment.acceptLate && (
            <Text as="span" variant="caption" tone="muted">
              {' '}
              · 늦게 내도 받아요
            </Text>
          )}
        </Text>
        {assignment.opensAt && (
          <Text as="p" variant="body">
            <Text as="span" variant="body" weight="semibold">
              기간{' '}
            </Text>
            {momentText(assignment.opensAt)} ~ {momentText(assignment.dueAt)}
          </Text>
        )}
      </div>
      {assignment.description && (
        <section className="flex flex-col gap-1.5">
          <Text as="h3" variant="rowTitle">
            할 일
          </Text>
          <Text as="p" variant="body" className="whitespace-pre-line">
            {assignment.description}
          </Text>
        </section>
      )}
      <section className="flex flex-col gap-2">
        <Text as="h3" variant="rowTitle">
          제출
        </Text>
        {assignment.howToSubmit && (
          <Text
            as="p"
            variant="caption"
            tone="muted"
            className="whitespace-pre-line"
          >
            {assignment.howToSubmit}
          </Text>
        )}
        {notYet ? (
          <Text as="p" variant="body" tone="muted">
            {momentText(assignment.opensAt!)}부터 낼 수 있어요
          </Text>
        ) : !open ? (
          assignment.submission ? (
            <SubmittedView assignment={assignment} />
          ) : (
            <Text as="p" variant="body" tone="muted">
              마감이 지나 낼 수 없어요
            </Text>
          )
        ) : (
          <form
            noValidate
            className="flex flex-col gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              setTried(true);
              if (problem) return;
              curriculum.submit(assignment, {
                links: links.map((link) => link.trim()).filter(Boolean),
                memo: memo.trim() || null,
              });
            }}
          >
            <FieldGroup>
              {links.map((link, index) => (
                <Field key={index}>
                  <FieldLabel htmlFor={`assignment-link-${index}`}>
                    링크{links.length > 1 ? ` ${index + 1}` : ''}
                  </FieldLabel>
                  <Input
                    id={`assignment-link-${index}`}
                    type="url"
                    inputMode="url"
                    placeholder="https://"
                    autoComplete="off"
                    value={link}
                    maxLength={500}
                    onChange={(event) =>
                      setLinks(
                        links.map((item, at) =>
                          at === index ? event.target.value : item,
                        ),
                      )
                    }
                  />
                </Field>
              ))}
              <Field>
                <FieldLabel htmlFor="assignment-memo">메모</FieldLabel>
                <Textarea
                  id="assignment-memo"
                  value={memo}
                  maxLength={500}
                  placeholder="선택"
                  className="min-h-[76px]"
                  onChange={(event) => setMemo(event.target.value)}
                />
              </Field>
            </FieldGroup>
            {links.length < MAX_LINKS && (
              <Button
                type="button"
                variant="mint"
                size="sm"
                icon="add"
                className="self-start"
                onClick={() => setLinks([...links, ''])}
              >
                링크 추가
              </Button>
            )}
            <Text as="p" variant="caption" tone="muted">
              {late
                ? '마감이 지났어요. 지금 내면 늦게 냄으로 남아요'
                : '마감 전에는 몇 번이든 다시 낼 수 있어요. 낸 것은 호스트만 봐요'}
            </Text>
            {((tried && problem) || curriculum.submitError) && (
              <Text variant="caption" tone="destructive" role="alert">
                {(tried && problem) || curriculum.submitError}
              </Text>
            )}
            <Button
              type="submit"
              size="lg"
              block
              disabled={curriculum.submitting}
              aria-busy={curriculum.submitting || undefined}
            >
              {assignment.submission ? '다시 내기' : '과제 내기'}
            </Button>
            {assignment.submission && (
              <Button
                type="button"
                variant="plain"
                className="text-destructive"
                disabled={curriculum.submitting}
                onClick={() => setWithdrawing(true)}
              >
                낸 것 거두기
              </Button>
            )}
          </form>
        )}
      </section>
      {siblings.length > 0 && (
        <section className="flex flex-col gap-1">
          <Text as="h3" variant="rowTitle">
            같은 챕터의 과제
          </Text>
          <ul>
            {siblings.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => curriculum.open(item)}
                  className="-mx-2 flex w-[calc(100%+16px)] items-center gap-3 rounded-lg px-2 py-2 text-left outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Text as="span" variant="body" className="min-w-0 flex-1">
                    {item.title}
                  </Text>
                  <Text
                    as="span"
                    variant="caption"
                    weight="semibold"
                    className={
                      item.status === 'SUBMITTED' || item.status === 'LATE'
                        ? 'text-primary'
                        : 'text-muted-foreground'
                    }
                  >
                    {STATUS_TEXT[item.status ?? 'NOT_SUBMITTED']}
                  </Text>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <ConfirmDialog
        open={withdrawing}
        onOpenChange={setWithdrawing}
        title="낸 것을 거둘까요"
        message="거두면 아직 안 낸 것으로 돌아가요"
        action="거두기"
        variant="destructive-fill"
        pending={curriculum.submitting}
        onConfirm={() => {
          setWithdrawing(false);
          curriculum.submit(assignment, null);
        }}
      />
    </div>
  );
}

/** 마감 뒤의 낸 것(읽기만): 링크와 메모, 낸 때 */
function SubmittedView({ assignment }: { assignment: Assignment }) {
  const submission = assignment.submission!;
  return (
    <div className="flex flex-col gap-1.5 rounded-xl bg-card dark:bg-transparent dark:border dark:border-border px-4 py-3">
      {submission.links.map((link) => (
        <a
          key={link}
          href={link}
          target="_blank"
          rel="noreferrer"
          className="break-all text-body font-semibold text-primary"
        >
          {link}
          <span className="sr-only">, 새 창</span>
        </a>
      ))}
      {submission.memo && (
        <Text as="p" variant="body" className="whitespace-pre-line">
          {submission.memo}
        </Text>
      )}
      <Text as="p" variant="caption" tone="muted">
        {new Intl.DateTimeFormat('ko-KR', {
          timeZone: 'Asia/Seoul',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23',
        }).format(new Date(submission.submittedAt))}
        {submission.late ? ' · 늦게 냄' : ' 냄'}
      </Text>
    </div>
  );
}
