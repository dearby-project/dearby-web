'use client';

import Link from 'next/link';
import {
  Button,
  ButtonGroup,
  FieldError,
  FormAnswerInput,
  ItemGroup,
  ListRow,
  RadioGroup,
  RadioGroupItem,
  Sheet,
  Text,
  type FormQuestion,
} from '@dearby/design-system';
import {
  answerText,
  type AnswerValue,
  type Question,
  type QuestionKind,
} from '@/entities/participation';
import { startNavigation } from '@/shared/lib';
import { AdaptiveSheetContent, ConfirmDialog } from '@/shared/ui';
import type { JoinFlow } from '../model/join-flow';

/** 서버 질문 종류 → 디자인 시스템 답 칸 종류 */
const FORM_KIND: Record<QuestionKind, FormQuestion['kind']> = {
  SHORT_TEXT: 'short',
  LONG_TEXT: 'long',
  SINGLE_CHOICE: 'one',
  MULTIPLE_CHOICE: 'many',
  LINK: 'link',
};

/** 질문 하나의 답 칸(디자인 시스템 FormAnswerInput): 질문 글 · 필수, 설명(있으면), 답 칸, 칸의 문제 한 줄 */
function AnswerField({
  question,
  value,
  error,
  onChange,
}: {
  question: Question;
  value: AnswerValue;
  error?: string;
  onChange: (value: AnswerValue) => void;
}) {
  const errorId = `answer-${question.id}-error`;
  return (
    <div role="group" aria-describedby={error ? errorId : undefined}>
      <FormAnswerInput
        question={{
          text: question.title,
          kind: FORM_KIND[question.kind],
          required: question.required,
          options: question.options,
        }}
        value={value}
        onChange={(next) => onChange(next as AnswerValue)}
      >
        <FormAnswerInput.Label />
        {question.description && (
          <Text
            as="p"
            variant="caption"
            tone="muted"
            className="-mt-1.5 mx-1 mb-2.5 whitespace-pre-line"
          >
            {question.description}
          </Text>
        )}
        <FormAnswerInput.Answer />
      </FormAnswerInput>
      {error && (
        <FieldError id={errorId} className="mx-1 mt-1.5">
          {error}
        </FieldError>
      )}
    </div>
  );
}

/**
 * "지원할 때 고름" 구분 하나의 트랙 고르기: 구분 이름 아래 묶음 목록(줄 전체가 라벨, 오른쪽 라디오).
 * 정원이 있으면 "정원 n명", 이 시트에서 정원이 찼다고 들은 트랙은 "정원이 찼어요"이고 고를 수 없다
 */
function TrackPicker({
  group,
  value,
  full,
  error,
  onChange,
}: {
  group: JoinFlow['trackGroups'][number];
  value: string | undefined;
  full: string[];
  error?: string;
  onChange: (trackId: string) => void;
}) {
  const labelId = `apply-group-${group.id}`;
  const errorId = `${labelId}-error`;
  return (
    <div className="flex flex-col gap-2">
      <Text
        as="p"
        id={labelId}
        variant="body"
        weight="semibold"
        className="mx-1"
      >
        {group.name}
        <Text
          as="span"
          variant="caption"
          tone="accent"
          weight="semibold"
          className="ml-1.5"
        >
          필수
        </Text>
      </Text>
      <RadioGroup
        aria-labelledby={labelId}
        aria-describedby={error ? errorId : undefined}
        aria-required
        value={value ?? ''}
        onValueChange={onChange}
        className="grid gap-0 overflow-hidden rounded-md bg-card dark:bg-transparent dark:border dark:border-border [&>label+label]:border-t [&>label+label]:border-border"
      >
        {group.tracks.map((track) => {
          const isFull = full.includes(track.id);
          const note = isFull
            ? '정원이 찼어요'
            : track.capacity != null
              ? `정원 ${track.capacity}명`
              : null;
          return (
            <label
              key={track.id}
              className={`flex min-h-11 items-center gap-3 px-4 py-2 transition-colors has-[:focus-visible]:bg-accent/60 ${isFull ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <Text as="span" variant="bodyLarge" truncate>
                  {track.name}
                </Text>
                {note && (
                  <Text
                    as="span"
                    variant="caption"
                    tone={isFull ? 'destructive' : 'muted'}
                  >
                    {note}
                  </Text>
                )}
              </span>
              <RadioGroupItem value={track.id} disabled={isFull} />
            </label>
          );
        })}
      </RadioGroup>
      {error && (
        <FieldError id={errorId} className="mx-1">
          {error}
        </FieldError>
      )}
    </div>
  );
}

/** 내 상태 글 */
const STATE = {
  pending: '승인 대기 중',
  approved: '참여 확정',
  rejected: '참여하지 못했어요',
} as const;

/**
 * 회차 상세의 참여 막대(시안 ㉙-d 하단 CTA, 탭 막대 위 · 넓은 화면 홈은 칸 바닥): 참여 전에는 참여하기 · 참여 신청(확인 시트 ㉙-e),
 * 모집 중이 아니면 누를 수 없는 모집 예정 · 마감, 신청한 뒤에는 상태 글 · "지원서"(낸 답 보기, 대기 중이면 답 고치기) · 취소(다시 신청할 수 있으면 다시 신청).
 * 지원서 질문이 있는 활동은 확인 시트가 지원서다(질문마다 디자인 시스템 FormAnswerInput, 설명은 질문 아래, 칸의 문제는 칸 바로 아래).
 * 누를 수 없는 버튼은 반투명이라 내용 위에 떠 있어도 뒤가 비치지 않게 바탕색 면을 깐다(ApplyButton과 같다).
 * 그릴 것이 없으면(view none) 부르는 쪽이 막대 자리째 비운다(셸의 floating이 아래 여백을 잡는다)
 */
export function JoinBar({ flow }: { flow: JoinFlow }) {
  const { view } = flow;
  if (view.type === 'none') return null;
  return (
    <>
      {view.type === 'join' ? (
        <Button size="lg" block onClick={flow.start}>
          {view.label}
        </Button>
      ) : view.type === 'team' ? (
        <ButtonGroup
          variant="glass"
          className="h-16 w-full items-center gap-2 pl-5 pr-2"
        >
          <Text
            as="p"
            variant="body"
            weight="semibold"
            role="status"
            className="flex-1"
          >
            {view.note}
          </Text>
          <Button asChild className="rounded-full">
            <Link
              href={flow.teamPage}
              onNavigate={() => startNavigation(flow.teamPage)}
            >
              {view.label}
            </Link>
          </Button>
        </ButtonGroup>
      ) : view.type === 'closed' ? (
        <div className="rounded-[14px] bg-background">
          <Button size="lg" block disabled>
            {view.label}
          </Button>
        </div>
      ) : (
        <ButtonGroup
          variant="glass"
          className="h-16 w-full items-center gap-2 pl-5 pr-2"
        >
          <Text
            as="p"
            variant="body"
            weight="semibold"
            role="status"
            className="flex-1"
          >
            {view.type === 'approved' && flow.completed
              ? '수료했어요'
              : STATE[view.type]}
          </Text>
          {flow.hasApplication && (
            <Button
              variant="plain"
              className="rounded-full"
              onClick={() => flow.setViewing(true)}
            >
              지원서
            </Button>
          )}
          {view.type === 'rejected' ? (
            view.retry && (
              <Button className="rounded-full" onClick={flow.start}>
                다시 신청
              </Button>
            )
          ) : (
            <Button
              variant="plain"
              className="rounded-full text-destructive"
              onClick={flow.openCancel}
            >
              {flow.cancelKind === 'team'
                ? '팀 지원 취소'
                : view.type === 'pending'
                  ? '신청 취소'
                  : '참여 취소'}
            </Button>
          )}
        </ButtonGroup>
      )}
      <Sheet open={flow.confirming} onOpenChange={flow.setConfirming}>
        <AdaptiveSheetContent
          title={
            flow.asTeam && flow.mode === 'new'
              ? '팀으로 지원'
              : flow.mode === 'tracks'
                ? '트랙 바꾸기'
                : flow.revising
                  ? '지원서 고치기'
                  : flow.questions.length > 0
                    ? '지원서'
                    : flow.instant
                      ? '참여할까요'
                      : '참여를 신청할까요'
          }
          size={flow.questions.length > 0 ? 'large' : 'default'}
        >
          <form
            noValidate
            className="flex flex-col gap-4 pb-1 pt-2"
            onSubmit={(event) => {
              event.preventDefault();
              flow.confirm();
            }}
          >
            {flow.mode !== 'answers' &&
              flow.trackGroups.map((group) => (
                <TrackPicker
                  key={group.id}
                  group={group}
                  value={flow.picks[group.id]}
                  full={flow.fullTracks}
                  error={flow.picks[group.id] ? undefined : flow.trackError}
                  onChange={(trackId) => flow.pick(group.id, trackId)}
                />
              ))}
            {flow.mode !== 'tracks' &&
              flow.questions.map((question) => (
                <AnswerField
                  key={question.id}
                  question={question}
                  value={flow.values[question.id] ?? null}
                  error={flow.fieldError(question.id)}
                  onChange={(value) => flow.setValue(question.id, value)}
                />
              ))}
            <Text as="p" variant="body" tone="muted">
              {flow.asTeam && flow.mode === 'new'
                ? `${flow.team?.name ?? ''} 팀원 ${flow.team?.members.length ?? 0}명이 함께 신청돼요. 트랙과 지원서는 팀장이 팀을 대표해 한 번 정해요`
                : flow.mode === 'tracks'
                  ? '모집이 끝나기 전까지 바꿀 수 있어요. 그 뒤에는 개설자만 바꿔요'
                  : flow.questions.length > 0
                    ? '개설자에게 이름 · 핸들 · 사진과 답이 보여요'
                    : '개설자에게 이름 · 핸들 · 사진이 보여요'}
            </Text>
            {flow.applyError && (
              <Text variant="caption" tone="destructive" role="alert">
                {flow.applyError}
              </Text>
            )}
            <Button
              type="submit"
              size="lg"
              block
              disabled={flow.applying}
              aria-busy={flow.applying || undefined}
            >
              {flow.mode !== 'new'
                ? '저장'
                : flow.asTeam
                  ? '팀으로 지원'
                  : flow.instant
                    ? '참여'
                    : '신청'}
            </Button>
          </form>
        </AdaptiveSheetContent>
      </Sheet>
      <Sheet open={flow.viewing} onOpenChange={flow.setViewing}>
        <AdaptiveSheetContent title="내 지원서">
          <div className="flex flex-col gap-4 pb-1 pt-2">
            {flow.myTracks.length > 0 && (
              <ItemGroup aria-label="지원한 트랙">
                {flow.myTracks.map((item) => (
                  <ListRow
                    key={item.group}
                    title={item.group}
                    trailing={item.track}
                  />
                ))}
              </ItemGroup>
            )}
            {flow.canChangeTracks && (
              <Button
                size="lg"
                variant="outline"
                block
                onClick={flow.changeTracks}
              >
                트랙 바꾸기
              </Button>
            )}
            {flow.answers.length > 0 ? (
              <ItemGroup aria-label="낸 답">
                {flow.answers.map((answer) => (
                  <ListRow
                    key={answer.questionId}
                    title={answer.title}
                    subtitle={
                      <span className="whitespace-pre-line break-words">
                        {answerText(answer)}
                      </span>
                    }
                  />
                ))}
              </ItemGroup>
            ) : (
              flow.questions.length > 0 && (
                <Text as="p" variant="body" tone="muted">
                  낸 답이 없어요
                </Text>
              )
            )}
            {flow.canRevise && (
              <Button size="lg" variant="outline" block onClick={flow.revise}>
                답 고치기
              </Button>
            )}
          </div>
        </AdaptiveSheetContent>
      </Sheet>
      <ConfirmDialog
        open={flow.canceling}
        onOpenChange={flow.setCanceling}
        title={
          flow.cancelKind === 'team'
            ? '팀 지원 취소'
            : view.type === 'pending'
              ? '신청 취소'
              : '참여 취소'
        }
        message={
          flow.cancelKind === 'team'
            ? '팀원 모두의 신청이 취소되고 팀은 꾸리는 중으로 돌아가요'
            : flow.cancelKind === 'member'
              ? '나만 신청이 취소되고 팀은 그대로예요'
              : '취소하면 이 활동의 내 기록이 지워져요'
        }
        action="취소하기"
        variant="destructive-fill"
        pending={flow.removing}
        error={flow.cancelError}
        onConfirm={flow.confirmCancel}
      />
    </>
  );
}
