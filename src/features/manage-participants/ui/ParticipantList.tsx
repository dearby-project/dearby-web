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
import { useState } from 'react';
import type { ApprovalStatus, Participant } from '@/entities/participation';
import type { Team } from '@/entities/team';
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
      // 지난 활동 추가: 참여했다고 적어 확인을 받은 참가자
      participant.confirmationRequest && '참여 확인 요청',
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

/** 목록의 덩어리: 개인 한 줄, 또는 같은 팀으로 지원한 사람들(처음 나온 자리에 한 덩어리로) */
type Chunk =
  | { kind: 'one'; participant: Participant }
  | { kind: 'team'; teamId: string; people: Participant[] };

function chunksOf(
  people: Participant[],
  teamOf: (participant: Participant) => string | null,
): Chunk[] {
  const chunks: Chunk[] = [];
  const byTeam = new Map<string, Participant[]>();
  for (const participant of people) {
    const teamId = teamOf(participant);
    if (!teamId) {
      chunks.push({ kind: 'one', participant });
      continue;
    }
    const members = byTeam.get(teamId);
    if (members) members.push(participant);
    else {
      const list = [participant];
      byTeam.set(teamId, list);
      chunks.push({ kind: 'team', teamId, people: list });
    }
  }
  return chunks;
}

/** 참여 중 팀 줄의 꾸린 쪽 */
const ORIGIN = {
  PRE_APPLY: '지원한 팀',
  IN_ACTIVITY: '참가자끼리 꾸린 팀',
  HOST: '호스트가 나눈 팀',
} as const;

/** 팀 줄의 앞 원(팀 이름 첫 글자) */
const teamAvatar = (name: string) => (
  <Avatar size="sm" fallback={name.slice(0, 1)} className="rounded-[10px]" />
);

/**
 * 참여자 목록(시안 ㉙-k): 승인 대기 | 참여 중(| 거절, 있을 때만) 분할 전환과 기본 프로필 행. 행을 누르면 결정 시트.
 * 선발 결과를 쓰는 활동(selection)의 승인 대기는 지금 단계마다 묶음이다: 머리에 단계 이름 · 수와 "여러 명 표시" · "발표하기"(한꺼번에 발표),
 * 행 오른쪽에 발표 전 표시(통과 · 탈락). "여러 명 표시"를 누르면 그 묶음의 행이 체크 줄이 되고 아래 막대에서 한 번에 표시한다.
 * 참여 중 탭은 지금 든 팀(currentTeamId: 활동 안에서 꾸린 팀 · 호스트가 나눈 팀 · 옮긴 팀)으로, 승인 대기 · 거절은 팀으로 지원한 묶음(teamId)으로 묶는다(서버 #281).
 * 팀으로 지원한 사람들은 팀 한 줄로 묶이고(계약 02 "호스트의 지원자 목록에는 팀이 한 줄로 나오고, 펼치면 팀원이 보입니다"),
 * 누르면 펼쳐 팀원 줄과(대기 중이고 표시 없이 정하는 활동이면) "팀 승인" · "팀 거절"이 나온다. 표시 · 발표를 쓰는 활동은 팀원 한 명에 표시하면
 * 서버가 그 팀 모두에 같은 표시를 붙이고, 여러 명 표시에서 팀 줄의 체크는 팀원 모두를 고른다.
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
  const [open, setOpen] = useState<string[]>([]);
  const toggleTeam = (teamId: string) =>
    setOpen((current) =>
      current.includes(teamId)
        ? current.filter((id) => id !== teamId)
        : [...current, teamId],
    );
  /** 팀 한 덩어리: 팀 줄과 펼친 팀원 줄 */
  const teamRows = (
    teamId: string,
    people: Participant[],
    picking?: string[],
  ) => {
    const team: Team | undefined = flow.teams.get(teamId);
    const name = team?.name ?? '팀';
    const leader = team?.members.find((member) => member.leader);
    const subtitle = [
      `팀 · ${people.length}명`,
      leader && `팀장 ${leader.name ?? leader.handle ?? ''}`,
      // 참여 중은 지금 든 팀으로 묶어 팀원마다 트랙이 다를 수 있어 꾸린 쪽을 적는다
      ...(flow.tab === 'APPROVED'
        ? [team && ORIGIN[team.origin]]
        : (people[0]?.trackIds ?? []).flatMap(
            (id) => trackNames.get(id) ?? [],
          )),
    ]
      .filter(Boolean)
      .join(' · ');
    const mark = people.find((person) => person.selection?.mark)?.selection
      ?.mark;
    if (picking) {
      const ids = people.map((person) => person.userId);
      const all = ids.every((id) => picking.includes(id));
      return (
        <ListRow
          key={teamId}
          media={teamAvatar(name)}
          title={name}
          subtitle={subtitle}
          selected={all}
          trailing={
            <Checkbox
              className="size-6"
              aria-label={`${name} 팀 고르기`}
              checked={all}
              onCheckedChange={() =>
                ids
                  .filter((id) => picking.includes(id) === all)
                  .forEach((id) => selection.togglePick(id))
              }
            />
          }
        />
      );
    }
    const expanded = open.includes(teamId);
    const pending = people.every(
      (person) => person.approvalStatus === 'PENDING',
    );
    return [
      <ListRow
        key={teamId}
        media={teamAvatar(name)}
        title={name}
        subtitle={subtitle}
        trailing={
          <span className="flex items-center gap-2">
            {flow.tab === 'PENDING' && mark && MARK_BADGE[mark]}
            <Icon
              name="chevronDown"
              className={`size-4 transition-transform ${expanded ? 'rotate-180' : ''}`}
            />
          </span>
        }
        onClick={() => toggleTeam(teamId)}
      />,
      ...(expanded
        ? [
            ...people.map((person) => row(person, undefined, true)),
            pending &&
              selection.canDecide &&
              !(selection.available && selection.usesMarks) &&
              team && (
                <div
                  key={`${teamId}-actions`}
                  className="flex justify-end gap-2 px-4 py-2"
                >
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={flow.decidingTeam}
                    onClick={() => flow.openTeamReject(team)}
                  >
                    팀 거절
                  </Button>
                  <Button
                    variant="mint"
                    size="sm"
                    disabled={flow.decidingTeam}
                    onClick={() => flow.approveTeam(team)}
                  >
                    팀 승인
                  </Button>
                </div>
              ),
          ]
        : []),
    ];
  };
  const rows = (people: Participant[], picking?: string[]) =>
    chunksOf(people, flow.teamOf).flatMap((chunk) =>
      chunk.kind === 'one'
        ? [row(chunk.participant, picking)]
        : teamRows(chunk.teamId, chunk.people, picking),
    );
  const tabs: ApprovalStatus[] =
    counts.REJECTED > 0 || flow.tab === 'REJECTED'
      ? ['PENDING', 'APPROVED', 'REJECTED']
      : ['PENDING', 'APPROVED'];
  const row = (
    participant: Participant,
    picking?: string[],
    inTeam?: boolean,
  ) =>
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
        className={inTeam ? 'pl-10' : undefined}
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
      {flow.confirmations.length > 0 && (
        <section
          aria-labelledby="confirmation-requests"
          className="flex flex-col gap-2"
        >
          <Text id="confirmation-requests" variant="rowTitle" className="px-1">
            참여 확인 요청{' '}
            <Text as="span" variant="body" tone="muted">
              {flow.confirmations.length}명
            </Text>
          </Text>
          <Text as="p" variant="caption" tone="muted" className="px-1">
            Dearby를 쓰기 전에 참여했다고 적은 사람이에요. 확인하면 참가자가
            돼요
          </Text>
          <ItemGroup>
            {flow.confirmations.map((participant) => (
              <ListRow
                key={participant.userId}
                media={avatarOf(participant, 'sm')}
                title={nameOf(participant)}
                subtitle={
                  [
                    participant.handle && `@${participant.handle}`,
                    participant.requestedCompletion && '수료했다고 적었어요',
                  ]
                    .filter(Boolean)
                    .join(' · ') || undefined
                }
                trailing={
                  <span className="flex items-center gap-2">
                    {participant.approvalStatus === 'REJECTED' && (
                      <Badge variant="muted" size="sm">
                        거절함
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
            ))}
          </ItemGroup>
        </section>
      )}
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
                <ItemGroup>{rows(group.people, picking)}</ItemGroup>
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
          <ItemGroup>{rows(flow.shown)}</ItemGroup>
        </div>
      )}
    </div>
  );
}
