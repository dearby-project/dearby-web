'use client';

import {
  Avatar,
  Badge,
  Button,
  Checkbox,
  Icon,
  ItemGroup,
  ListRow,
  Segmented,
  Text,
} from '@dearby/design-system';
import type { ApprovalStatus, Participant } from '@/entities/participation';
import { groupTitle } from '../lib/selection';
import type { ParticipantsFlow } from '../model/participants-flow';
import type { SelectionFlow } from '../model/selection-flow';

/** 이름이 없으면(프로필 없음) 핸들, 그것도 없으면 이 글 */
export const nameOf = (participant: Participant) =>
  participant.name ?? participant.handle ?? '이름 없음';

/** 행의 앞 사진(없으면 첫 글자) */
export const avatarOf = (participant: Participant, size: 'sm' | 'md') => (
  <Avatar
    size={size}
    src={participant.imageUrl ?? undefined}
    fallback={nameOf(participant).slice(0, 1)}
  />
);

const EMPTY: Record<ApprovalStatus, string> = {
  PENDING: '승인을 기다리는 신청이 없어요',
  APPROVED: '아직 참여한 사람이 없어요',
  REJECTED: '거절한 신청이 없어요',
};

/** 행의 보조 줄: @핸들 · 트랙 이름 · (거절이면) 탈락한 단계 */
function subtitleOf(participant: Participant, trackNames: Map<string, string>) {
  return (
    [
      participant.handle && `@${participant.handle}`,
      ...(participant.trackIds ?? []).flatMap((id) => trackNames.get(id) ?? []),
      participant.approvalStatus === 'REJECTED' &&
        participant.selection?.failedStage?.name &&
        `${participant.selection.failedStage.name}에서 탈락`,
    ]
      .filter(Boolean)
      .join(' · ') || undefined
  );
}

/** 발표 전 표시 배지(바로 알림이면 표시가 곧 발표라 대기 목록에 남지 않는다) */
const MARK_BADGE = {
  PASSED: (
    <Badge variant="mint" size="sm">
      통과
    </Badge>
  ),
  FAILED: (
    <Badge variant="destructive" size="sm">
      탈락
    </Badge>
  ),
} as const;

/**
 * 참여자 목록(시안 ㉙-k): 승인 대기 | 참여 중(| 거절, 있을 때만) 분할 전환과 기본 프로필 행. 행을 누르면 결정 시트.
 * 선발 결과를 쓰는 활동(selection)의 승인 대기는 지금 단계마다 묶음이다: 머리에 단계 이름 · 수와 "여러 명 표시" · "발표하기"(한꺼번에 발표),
 * 행 오른쪽에 발표 전 표시(통과 · 탈락). "여러 명 표시"를 누르면 그 묶음의 행이 체크 줄이 되고 아래 막대에서 한 번에 표시한다.
 * 시안 행의 조건 근거 한 줄(인증됨)은 서버에 없다
 */
export function ParticipantList({
  flow,
  selection,
  trackNames,
}: {
  flow: ParticipantsFlow;
  selection: SelectionFlow;
  trackNames: Map<string, string>;
}) {
  const { counts } = flow;
  const tabs: ApprovalStatus[] =
    counts.REJECTED > 0 || flow.tab === 'REJECTED'
      ? ['PENDING', 'APPROVED', 'REJECTED']
      : ['PENDING', 'APPROVED'];
  const row = (participant: Participant, picking?: string[]) =>
    picking ? (
      // 고르는 동안은 줄 대신 체크박스를 누른다(이름은 체크박스의 읽기 이름)
      <ListRow
        key={participant.userId}
        media={avatarOf(participant, 'sm')}
        title={nameOf(participant)}
        subtitle={subtitleOf(participant, trackNames)}
        selected={picking.includes(participant.userId)}
        trailing={
          <Checkbox
            className="size-6"
            aria-label={`${nameOf(participant)} 고르기`}
            checked={picking.includes(participant.userId)}
            onCheckedChange={() => selection.togglePick(participant.userId)}
          />
        }
      />
    ) : (
      <ListRow
        key={participant.userId}
        media={avatarOf(participant, 'sm')}
        title={nameOf(participant)}
        subtitle={subtitleOf(participant, trackNames)}
        trailing={
          <span className="flex items-center gap-2">
            {participant.approvalStatus === 'PENDING' &&
              participant.selection?.mark &&
              MARK_BADGE[participant.selection.mark]}
            {participant.approvalStatus === 'APPROVED' &&
              participant.completedAt && (
                <Badge variant="muted" size="sm">
                  수료
                </Badge>
              )}
            <Icon name="chevronRight" className="size-4" />
          </span>
        }
        onClick={() => {
          selection.resetMark();
          selection.resetCompletion();
          flow.select(participant);
        }}
      />
    );
  const grouped =
    flow.tab === 'PENDING' && selection.available && selection.usesMarks;
  return (
    <div className="flex flex-col gap-5 pt-2">
      <Segmented
        label="참여자 나누기"
        items={tabs}
        value={flow.tab}
        onChange={flow.setTab}
        labels={{
          PENDING: `승인 대기 ${counts.PENDING}`,
          APPROVED: `참여 중 ${counts.APPROVED}`,
          REJECTED: `거절 ${counts.REJECTED}`,
        }}
      />
      {flow.shown.length === 0 ? (
        <Text variant="body" tone="muted" className="py-10 text-center">
          {EMPTY[flow.tab]}
        </Text>
      ) : grouped ? (
        selection.groups
          .filter((group) => group.people.length > 0)
          .map((group) => {
            const picking =
              selection.picking?.stageId === group.stageId
                ? selection.picking.ids
                : undefined;
            const marked = group.people.some(
              (participant) => participant.selection?.mark,
            );
            const headId = `stage-${group.stageId ?? 'one'}`;
            return (
              <section
                key={group.stageId ?? 'one'}
                aria-labelledby={headId}
                className="flex flex-col gap-2"
              >
                <div className="flex min-h-9 items-center gap-2 px-1">
                  <Text id={headId} variant="rowTitle" className="flex-1">
                    {groupTitle(group)}{' '}
                    <Text as="span" variant="body" tone="muted">
                      {group.people.length}명
                    </Text>
                  </Text>
                  {selection.canDecide &&
                    (picking ? (
                      <Button
                        variant="plain"
                        size="sm"
                        onClick={selection.cancelPick}
                      >
                        취소
                      </Button>
                    ) : (
                      <>
                        <Button
                          variant="plain"
                          size="sm"
                          onClick={() => selection.startPick(group.stageId)}
                        >
                          여러 명 표시
                        </Button>
                        {selection.notice === 'BATCH' && (
                          <Button
                            variant="mint"
                            size="sm"
                            disabled={!marked}
                            onClick={() => selection.openAnnounce(group)}
                          >
                            발표하기
                          </Button>
                        )}
                      </>
                    ))}
                </div>
                <ItemGroup>
                  {group.people.map((participant) => row(participant, picking))}
                </ItemGroup>
              </section>
            );
          })
      ) : (
        <div className="flex flex-col gap-2">
          {flow.tab === 'APPROVED' &&
            selection.canComplete &&
            selection.uncompleted > 0 && (
              <div className="flex justify-end">
                <Button
                  variant="mint"
                  size="sm"
                  onClick={selection.openCompleteAll}
                >
                  모두 수료 표시
                </Button>
              </div>
            )}
          <ItemGroup>
            {flow.shown.map((participant) => row(participant))}
          </ItemGroup>
        </div>
      )}
    </div>
  );
}
