'use client';

import Link from 'next/link';
import {
  Button,
  ItemGroup,
  ListRow,
  Sheet,
  Skeleton,
  Switch,
  Text,
} from '@dearby/design-system';
import { useState } from 'react';
import { answerText, type Participant } from '@/entities/participation';
import { startNavigation } from '@/shared/lib';
import { AdaptiveSheetContent } from '@/shared/ui';
import type { ParticipantsFlow } from '../model/participants-flow';
import type { SelectionFlow } from '../model/selection-flow';
import { avatarOf, nameOf } from './ParticipantList';

/** 신청한 때(서울 날짜와 시각) */
const appliedText = (iso: string) =>
  new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(iso));

/**
 * 참여자 시트(시안 ㉙-k2 최소 정보): 기본 프로필(핸들이 있으면 공개 프로필로) · 신청한 때 · 지금 든 팀(과 다르면 지원한 팀) · 지원서 답(질문 순서, 답하지 않은 질문은 없다, 링크는 새 창), 아래 결정 버튼.
 * 대기는 거절 | 승인, 참여 중은 내보내기(서버의 거절), 거절은 승인. 내보내기 · 거절은 다시 승인할 수 있다.
 * 시안의 조건 근거 · 인증 이력 · 디스코드 이름과 거절 사유 시트(㉙-k3)는 서버에 없다(#187)
 */
export function ParticipantSheet({
  flow,
  selection,
}: {
  flow: ParticipantsFlow;
  selection: SelectionFlow;
}) {
  const participant = flow.selected;
  // 대기 중인 지원자를 단계 표시로 정하는 활동(한꺼번에 발표이거나 단계가 여럿)
  const marking =
    participant?.approvalStatus === 'PENDING' &&
    selection.available &&
    selection.usesMarks &&
    selection.canDecide;
  const stage = participant?.selection?.currentStage?.name;
  const mark = participant?.selection?.mark ?? null;
  const now = selection.notice === 'IMMEDIATE';
  const href = participant?.handle ? `/users/${participant.handle}` : null;
  // 지금 든 팀과 팀으로 지원한 팀(서버 #281). 둘이 다르면(지원한 팀에서 옮김 · 개인 지원 뒤 활동 안 팀) 둘 다 보인다
  const teamName = (id: string | null | undefined) =>
    id ? (flow.teams.get(id)?.name ?? '팀') : null;
  const current = teamName(participant?.currentTeamId);
  const applied = teamName(participant?.teamId);
  return (
    <Sheet
      open={participant !== undefined}
      onOpenChange={(open) => !open && flow.select(null)}
    >
      <AdaptiveSheetContent title="참여자">
        {participant && (
          <div className="flex flex-col gap-4 pb-1 pt-2">
            <ItemGroup>
              {href ? (
                <ListRow
                  asChild
                  media={avatarOf(participant, 'md')}
                  title={nameOf(participant)}
                  subtitle={`@${participant.handle}`}
                >
                  <Link href={href} onNavigate={() => startNavigation(href)} />
                </ListRow>
              ) : (
                <ListRow
                  media={avatarOf(participant, 'md')}
                  title={nameOf(participant)}
                />
              )}
              <ListRow
                title="신청"
                trailing={appliedText(participant.appliedAt)}
              />
              {current && <ListRow title="팀" trailing={current} />}
              {applied && applied !== current && (
                <ListRow title="지원한 팀" trailing={applied} />
              )}
              {participant.completedAt && (
                <ListRow
                  title="수료"
                  trailing={appliedText(participant.completedAt)}
                />
              )}
            </ItemGroup>
            {flow.answersLoading ? (
              <Skeleton className="h-[64px] w-full rounded-xl" />
            ) : flow.answersFailed ? (
              <Text as="p" variant="caption" tone="muted" role="alert">
                지원서를 불러오지 못했어요
              </Text>
            ) : (
              flow.answers &&
              flow.answers.length > 0 && (
                <ItemGroup aria-label="지원서">
                  {flow.answers.map((answer) => (
                    <ListRow
                      key={answer.questionId}
                      title={answer.title}
                      subtitle={
                        answer.kind === 'LINK' && answer.text ? (
                          <a
                            href={answer.text}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="break-all text-accent-foreground underline-offset-2 hover:underline"
                          >
                            {answer.text}
                          </a>
                        ) : (
                          <span className="whitespace-pre-line break-words">
                            {answerText(answer)}
                          </span>
                        )
                      }
                    />
                  ))}
                </ItemGroup>
              )
            )}
            {participant.confirmationRequest ? (
              <ConfirmationActions
                key={participant.userId}
                participant={participant}
                flow={flow}
                selection={selection}
              />
            ) : marking ? (
              <>
                <Text as="p" variant="body" tone="muted">
                  {stage ? `지금 단계: ${stage}` : '선발 결과'}
                  {mark &&
                    !now &&
                    ` · ${mark === 'PASSED' ? '통과' : '탈락'} 표시함`}
                  {now && ' · 누르면 바로 지원자에게 알려요'}
                </Text>
                {selection.markError && (
                  <Text variant="caption" tone="destructive" role="alert">
                    {selection.markError}
                  </Text>
                )}
                <div className="flex gap-3">
                  <Button
                    variant={mark === 'FAILED' ? 'destructive-fill' : 'outline'}
                    size="lg"
                    className="flex-1"
                    disabled={selection.marking}
                    aria-pressed={now ? undefined : mark === 'FAILED'}
                    onClick={() =>
                      selection.markOne(
                        participant,
                        !now && mark === 'FAILED' ? null : 'FAILED',
                        () => flow.select(null),
                      )
                    }
                  >
                    {now ? '불합격' : '탈락'}
                  </Button>
                  <Button
                    variant={mark === 'PASSED' || now ? 'default' : 'outline'}
                    size="lg"
                    className="flex-1"
                    disabled={selection.marking}
                    aria-pressed={now ? undefined : mark === 'PASSED'}
                    aria-busy={selection.marking || undefined}
                    onClick={() =>
                      selection.markOne(
                        participant,
                        !now && mark === 'PASSED' ? null : 'PASSED',
                        () => flow.select(null),
                      )
                    }
                  >
                    {now ? '합격' : '통과'}
                  </Button>
                </div>
              </>
            ) : (
              <>
                {participant.approvalStatus === 'APPROVED' &&
                  selection.canComplete && (
                    <>
                      {selection.completionError && (
                        <Text variant="caption" tone="destructive" role="alert">
                          {selection.completionError}
                        </Text>
                      )}
                      <Button
                        variant={participant.completedAt ? 'outline' : 'mint'}
                        size="lg"
                        block
                        disabled={selection.completing}
                        aria-busy={selection.completing || undefined}
                        onClick={() =>
                          selection.setCompleted(
                            participant.userId,
                            !participant.completedAt,
                            () => flow.select(null),
                          )
                        }
                      >
                        {participant.completedAt
                          ? '수료 표시 지우기'
                          : '수료로 표시'}
                      </Button>
                    </>
                  )}
                {flow.decideError && (
                  <Text variant="caption" tone="destructive" role="alert">
                    {flow.decideError}
                  </Text>
                )}
                <div className="flex gap-3">
                  {participant.approvalStatus !== 'REJECTED' && (
                    <Button
                      variant="outline"
                      size="lg"
                      className="flex-1"
                      disabled={flow.deciding}
                      onClick={() => flow.decide('REJECTED')}
                    >
                      {participant.approvalStatus === 'APPROVED'
                        ? '내보내기'
                        : '거절'}
                    </Button>
                  )}
                  {participant.approvalStatus !== 'APPROVED' && (
                    <Button
                      size="lg"
                      className="flex-1"
                      disabled={flow.deciding}
                      aria-busy={flow.deciding || undefined}
                      onClick={() => flow.decide('APPROVED')}
                    >
                      승인
                    </Button>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}

/**
 * 참여 확인 요청(지난 활동 추가, 서버 participation.md "호스트 쪽")의 결정: 회원이 이미 참여했다고 적은 것을 확인하면 확정된 참가자가 되고, 거절하면 거절이다(확인 ↔ 거절은 오갈 수 있다).
 * 수료는 호스트가 정한다: 회원이 수료했다고 했으면 처음부터 켜 둔다(이벤트에는 수료가 없다)
 */
function ConfirmationActions({
  participant,
  flow,
  selection,
}: {
  participant: Participant;
  flow: ParticipantsFlow;
  selection: SelectionFlow;
}) {
  const approved = participant.approvalStatus === 'APPROVED';
  const [completed, setCompleted] = useState(
    approved
      ? participant.completedAt != null
      : (participant.requestedCompletion ?? false),
  );
  const rejected = participant.approvalStatus === 'REJECTED';
  return (
    <>
      <Text as="p" variant="body" tone="muted">
        {approved
          ? '참여를 확인했어요. 수료 표시를 바꾸거나 거절로 되돌릴 수 있어요'
          : rejected
            ? '이 참여 확인 요청을 거절했어요. 다시 확인할 수 있어요'
            : '이 활동에 참여했다고 적어서 확인을 요청했어요. 확인하면 참가자가 돼요'}
      </Text>
      {selection.canComplete && (
        <ItemGroup>
          <ListRow
            icon="check"
            title="수료로 표시"
            subtitle={
              participant.requestedCompletion
                ? '수료했다고 적었어요'
                : undefined
            }
            trailing={
              <Switch
                aria-label="수료로 표시"
                checked={completed}
                onCheckedChange={setCompleted}
              />
            }
          />
        </ItemGroup>
      )}
      {flow.decideError && (
        <Text variant="caption" tone="destructive" role="alert">
          {flow.decideError}
        </Text>
      )}
      <div className="flex gap-3">
        {!rejected && (
          <Button
            variant="outline"
            size="lg"
            className="flex-1"
            disabled={flow.deciding || !selection.canDecide}
            onClick={() => flow.decideConfirmation('REJECTED', false)}
          >
            거절
          </Button>
        )}
        <Button
          size="lg"
          className="flex-1"
          disabled={flow.deciding || !selection.canDecide}
          aria-busy={flow.deciding || undefined}
          onClick={() =>
            flow.decideConfirmation(
              'APPROVED',
              selection.canComplete ? completed : undefined,
            )
          }
        >
          {approved ? '저장' : '확인'}
        </Button>
      </div>
    </>
  );
}
