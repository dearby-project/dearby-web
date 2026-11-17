'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import {
  Avatar,
  Badge,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Empty,
  EmptyHeader,
  EmptyTitle,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  ItemGroup,
  ListRow,
  RadioGroup,
  RadioGroupItem,
  Sheet,
  Svg,
  Switch,
  Text,
  Textarea,
  toast,
} from '@dearby/design-system';
import { contactPath, useReceivedCards } from '@/entities/card';
import { useMyActivity } from '@/entities/participation';
import { useSession } from '@/entities/session';
import { InvitationReportMenu } from '@/features/block-user';
import {
  teamErrorMessage,
  useActivityTeams,
  useCreateTeam,
  useInvitationActions,
  useJoinRequest,
  useMyInvitations,
  useMyTeam,
  useTeamActions,
  useTeamCandidates,
  useTeamOptOut,
  useTeamSettings,
  type Team,
  type TeamInvitation,
  type TeamPerson,
} from '@/entities/team';
import { startNavigation } from '@/shared/lib';
import {
  AdaptiveSheetContent,
  ConfirmDialog,
  LoadError,
  MORE_ICON,
} from '@/shared/ui';
import { MemberContacts } from './MemberContacts';
import { TeamRecord } from './TeamRecord';
import { TeamScreenSkeleton } from './skeletons';

const MESSAGE_MAX = 300;

const nameOf = (person: Pick<TeamPerson, 'name' | 'handle'>) =>
  person.name ?? person.handle ?? '이름 없음';
const avatarOf = (person: Pick<TeamPerson, 'name' | 'handle' | 'imageUrl'>) => (
  <Avatar
    size="sm"
    src={person.imageUrl ?? undefined}
    fallback={nameOf(person).slice(0, 1)}
  />
);

const STATUS = {
  FORMING: '꾸리는 중',
  APPLIED: '지원함',
  ACTIVE: '활동 중',
} as const;

const failed = (fallback: string) => (error: unknown) =>
  toast.error(teamErrorMessage(error, fallback));

/** 묶음 제목과 그 아래 내용 */
function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <Text as="h2" variant="rowTitle" className="px-1">
        {title}
      </Text>
      {children}
    </section>
  );
}

/**
 * 참가자의 팀 화면(/activities/{id}/team, 계약 02 "## 팀", 서버 team.md). 위에서부터:
 * 이 활동에 온 팀 초대(수락 · 거절, 답 메시지 한 번) → 내 팀(이름 · 상태 · 소개 · 팀원, 팀장의 일: 초대하기 · 이름 고치기 · 팀장 넘기기 · 내보내기 · 보낸 초대 거두기 · 합류 요청에 답하기 · 해체,
 * 팀원의 일: 나가기) → 팀이 없으면 팀 만들기, 활동 안 팀 꾸리기 기간이면 팀 찾기(팀 목록과 합류 요청, 팀이 없는 참가자)와 "초대 받지 않기".
 * 팀으로 지원하기는 활동 상세의 참여 막대(팀장)에서 한다
 */
export function TeamScreen({
  activityId,
  external,
}: {
  activityId: string;
  /** 바깥에서 지원하는 활동(수집한 활동)이면 팀 설정 없이 지원 전 팀을 꾸리고 팀장이 팀 기록을 남긴다(서버 #283). 모르면 undefined */
  external: boolean | undefined;
}) {
  const userId = useSession((state) => state.user?.id ?? null);
  const settings = useTeamSettings(activityId);
  const myTeam = useMyTeam(activityId);
  const invitations = useMyInvitations();
  const mine = useMyActivity(activityId);
  const confirmed = mine.data?.approvalStatus === 'APPROVED';
  const forming = settings.data?.formationOpen === true && confirmed;
  const optOut = useTeamOptOut(activityId, {
    enabled: settings.data?.inActivity === true && mine.data != null,
  });

  if (
    (settings.isError && !settings.data) ||
    (myTeam.isError && myTeam.data === undefined)
  )
    return (
      <LoadError
        message="팀을 불러오지 못했어요"
        onRetry={() => {
          void settings.refetch();
          void myTeam.refetch();
        }}
      />
    );
  if (!settings.data || myTeam.data === undefined || external === undefined)
    return <TeamScreenSkeleton />;

  const team = myTeam.data;
  const received = (invitations.data?.received ?? []).filter(
    (item) => item.team.activityId === activityId,
  );
  const invites = received.filter((item) => item.kind === 'INVITE');
  const requests = received.filter((item) => item.kind === 'JOIN_REQUEST');
  // 수집한 활동은 팀 설정 없이 누구나 지원 전 팀을 꾸린다(모집 마감 뒤는 서버가 409 TEAM_LOCKED)
  const preApply =
    external ||
    (settings.data.applyMode !== 'INDIVIDUAL' &&
      (mine.data?.approvalStatus == null ||
        mine.data.approvalStatus === 'REJECTED'));
  const range =
    settings.data.minMembers != null && settings.data.maxMembers != null
      ? `${settings.data.minMembers}~${settings.data.maxMembers}명`
      : null;

  return (
    <div className="flex flex-col gap-6 pt-2">
      {invites.length > 0 && (
        <Block title="받은 초대">
          <InvitationList items={invites} kind="INVITE" />
        </Block>
      )}
      {team ? (
        <MyTeam
          team={team}
          userId={userId}
          requests={requests}
          range={external ? null : range}
          forming={settings.data.formationOpen === true}
          activityId={activityId}
        />
      ) : preApply || forming ? (
        <>
          <CreateTeam
            activityId={activityId}
            range={external ? null : range}
            forming={forming}
            external={external}
          />
          {forming && <FindTeam activityId={activityId} userId={userId} />}
        </>
      ) : (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>
              {settings.data.applyMode === 'INDIVIDUAL' &&
              !settings.data.inActivity
                ? '이 활동은 팀을 꾸리지 않아요'
                : settings.data.inActivity && !confirmed
                  ? '참여가 확정된 사람만 팀을 꾸려요'
                  : '지금은 팀을 꾸릴 수 없어요'}
            </EmptyTitle>
          </EmptyHeader>
        </Empty>
      )}
      {optOut.query.data !== undefined && !team && (
        <ItemGroup>
          <ListRow
            title="초대 받지 않기"
            subtitle="켜면 팀 찾기 목록에서 빠지고 초대를 받지 않아요"
            trailing={
              <Switch
                aria-label="초대 받지 않기"
                checked={optOut.query.data}
                disabled={optOut.set.isPending}
                onCheckedChange={(on) =>
                  optOut.set.mutate(on, {
                    onSuccess: () =>
                      toast(on ? '초대를 받지 않아요' : '초대를 다시 받아요'),
                    onError: failed('바꾸지 못했어요. 다시 시도해 주세요'),
                  })
                }
              />
            }
          />
        </ItemGroup>
      )}
    </div>
  );
}

/** 받은 초대 · 합류 요청 목록: 보낸 사람 · 팀 · 메시지와 "답하기"(수락 · 거절 시트) */
function InvitationList({
  items,
  kind,
}: {
  items: TeamInvitation[];
  kind: TeamInvitation['kind'];
}) {
  const [answering, setAnswering] = useState<TeamInvitation | null>(null);
  return (
    <>
      <ItemGroup>
        {items.map((item) => (
          <ListRow
            key={item.id}
            media={avatarOf(item.sender)}
            title={nameOf(item.sender)}
            subtitle={[
              kind === 'INVITE'
                ? `${item.team.name} 팀에 초대했어요`
                : '합류를 요청했어요',
              item.message,
            ]
              .filter(Boolean)
              .join(' · ')}
            trailing={
              <span className="flex items-center gap-1">
                {/* 메시지가 있으면 신고(서버 #282, 받은 쪽만) */}
                {item.message && (
                  <InvitationReportMenu
                    invitationId={item.id}
                    handle={item.sender.handle}
                    name={nameOf(item.sender)}
                  />
                )}
                <Button
                  variant="mint"
                  size="sm"
                  onClick={() => setAnswering(item)}
                >
                  답하기
                </Button>
              </span>
            }
          />
        ))}
      </ItemGroup>
      <Sheet
        open={answering !== null}
        onOpenChange={(open) => !open && setAnswering(null)}
      >
        <AdaptiveSheetContent
          title={kind === 'INVITE' ? '팀 초대' : '합류 요청'}
        >
          {answering && (
            <AnswerForm
              invitation={answering}
              onDone={() => setAnswering(null)}
            />
          )}
        </AdaptiveSheetContent>
      </Sheet>
    </>
  );
}

/** 초대 · 합류 요청에 답하기: 받은 메시지, 답 메시지(선택, 한 번), 거절 · 수락 */
function AnswerForm({
  invitation,
  onDone,
}: {
  invitation: TeamInvitation;
  onDone: () => void;
}) {
  const { answer } = useInvitationActions();
  const [reply, setReply] = useState('');
  const invite = invitation.kind === 'INVITE';
  const run = (status: 'ACCEPTED' | 'DECLINED') =>
    answer.mutate(
      { id: invitation.id, status, reply: reply.trim() || null },
      {
        onSuccess: () => {
          toast(
            status === 'ACCEPTED'
              ? invite
                ? `${invitation.team.name} 팀에 들어갔어요`
                : `${nameOf(invitation.user)}님이 팀원이 됐어요`
              : invite
                ? '초대를 거절했어요'
                : '합류 요청을 거절했어요',
          );
          onDone();
        },
      },
    );
  return (
    <div className="flex flex-col gap-4 pb-1 pt-2">
      <Text as="p" variant="body">
        {invite
          ? `${nameOf(invitation.sender)}님이 ${invitation.team.name} 팀에 초대했어요`
          : `${nameOf(invitation.sender)}님이 ${invitation.team.name} 팀에 합류를 요청했어요`}
      </Text>
      {invitation.message && (
        <Text
          as="p"
          variant="body"
          tone="muted"
          className="whitespace-pre-line rounded-md bg-card dark:bg-transparent dark:border dark:border-border px-4 py-3"
        >
          {invitation.message}
        </Text>
      )}
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="invitation-reply">답 메시지(선택)</FieldLabel>
          <Textarea
            id="invitation-reply"
            value={reply}
            maxLength={MESSAGE_MAX}
            rows={3}
            onChange={(event) => setReply(event.target.value)}
          />
        </Field>
      </FieldGroup>
      <Text as="p" variant="caption" tone="muted">
        메시지는 한 번 주고받는 것으로 끝나요
      </Text>
      {answer.error && (
        <Text variant="caption" tone="destructive" role="alert">
          {teamErrorMessage(
            answer.error,
            '답하지 못했어요. 다시 시도해 주세요',
          )}
        </Text>
      )}
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="lg"
          className="flex-1"
          disabled={answer.isPending}
          onClick={() => run('DECLINED')}
        >
          거절
        </Button>
        <Button
          size="lg"
          className="flex-1"
          disabled={answer.isPending}
          onClick={() => run('ACCEPTED')}
        >
          수락
        </Button>
      </div>
    </div>
  );
}

/** 이름(30자) · 소개(300자) 폼. 만들기와 고치기가 함께 쓴다 */
function TeamForm({
  initial,
  action,
  pending,
  error,
  onSubmit,
}: {
  initial?: { name: string; intro: string | null };
  action: string;
  pending: boolean;
  error?: string;
  onSubmit: (body: { name: string; intro: string | null }) => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [intro, setIntro] = useState(initial?.intro ?? '');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (name.trim() && !pending)
      onSubmit({ name: name.trim(), intro: intro.trim() || null });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="my-team-name">팀 이름</FieldLabel>
          <Input
            id="my-team-name"
            value={name}
            maxLength={30}
            onChange={(event) => setName(event.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="my-team-intro">소개(선택)</FieldLabel>
          <Textarea
            id="my-team-intro"
            value={intro}
            maxLength={300}
            rows={3}
            onChange={(event) => setIntro(event.target.value)}
          />
        </Field>
      </FieldGroup>
      {error && (
        <Text variant="caption" tone="destructive" role="alert">
          {error}
        </Text>
      )}
      <Button
        type="submit"
        size="lg"
        block
        disabled={!name.trim() || pending}
        aria-busy={pending || undefined}
      >
        {action}
      </Button>
    </form>
  );
}

/** 팀이 없을 때의 팀 만들기 */
function CreateTeam({
  activityId,
  range,
  forming,
  external,
}: {
  activityId: string;
  range: string | null;
  forming: boolean;
  external: boolean;
}) {
  const create = useCreateTeam(activityId);
  return (
    <Block title="팀 만들기">
      <Text as="p" variant="body" tone="muted" className="px-1">
        {forming
          ? '만든 사람이 팀장이에요. 같은 활동의 확정된 참가자를 초대할 수 있어요'
          : '만든 사람이 팀장이에요. 서로 명함을 주고받았거나 참가자 목록에서 서로 보이는 사람을 초대할 수 있어요'}
      </Text>
      {external && (
        <Text as="p" variant="caption" tone="muted" className="px-1">
          지원은 바깥 사이트에서 하고, 지원함 · 합격 · 불합격은 팀장이 팀의
          기록으로 남겨요
        </Text>
      )}
      {range && (
        <Text as="p" variant="caption" tone="muted" className="px-1">
          팀 인원 {range}
        </Text>
      )}
      <TeamForm
        action="팀 만들기"
        pending={create.isPending}
        error={
          create.error
            ? teamErrorMessage(
                create.error,
                '만들지 못했어요. 다시 시도해 주세요',
              )
            : undefined
        }
        onSubmit={(body) =>
          create.mutate(body, {
            onSuccess: (team) => toast(`${team.name} 팀을 만들었어요`),
          })
        }
      />
    </Block>
  );
}

/** 활동 안 팀 꾸리기의 팀 찾기: 팀 목록(합류 요청)과 아직 팀이 없는 참가자 */
function FindTeam({
  activityId,
  userId,
}: {
  activityId: string;
  userId: string | null;
}) {
  const teams = useActivityTeams(activityId);
  const candidates = useTeamCandidates(activityId);
  const join = useJoinRequest();
  const [asking, setAsking] = useState<Team | null>(null);
  const [message, setMessage] = useState('');
  const loose = (candidates.data ?? []).filter(
    (person) => !person.teamId && person.userId !== userId,
  );
  return (
    <>
      <Block title="팀 찾기">
        {!teams.data ? null : teams.data.length === 0 ? (
          <Text as="p" variant="body" tone="muted" className="px-1">
            아직 꾸린 팀이 없어요
          </Text>
        ) : (
          <ItemGroup>
            {teams.data.map((team) => {
              const full =
                team.maxMembers != null &&
                team.members.length >= team.maxMembers;
              return (
                <ListRow
                  key={team.id}
                  title={team.name}
                  subtitle={[`${team.members.length}명`, team.intro]
                    .filter(Boolean)
                    .join(' · ')}
                  trailing={
                    <Button
                      variant="mint"
                      size="sm"
                      disabled={full || !team.leaderId}
                      onClick={() => {
                        join.reset();
                        setMessage('');
                        setAsking(team);
                      }}
                    >
                      {full ? '꽉 찼어요' : '합류 요청'}
                    </Button>
                  }
                />
              );
            })}
          </ItemGroup>
        )}
      </Block>
      {loose.length > 0 && (
        <Block title="아직 팀이 없는 참가자">
          <ItemGroup>
            {loose.map((person) => (
              <ListRow
                key={person.userId}
                media={avatarOf(person)}
                title={nameOf(person)}
                subtitle={person.bio ?? undefined}
              />
            ))}
          </ItemGroup>
          <Text as="p" variant="caption" tone="muted" className="px-1">
            팀을 만들면 이 사람들을 초대할 수 있어요. 연락처는 보이지 않아요
          </Text>
        </Block>
      )}
      <Sheet
        open={asking !== null}
        onOpenChange={(open) => !open && setAsking(null)}
      >
        <AdaptiveSheetContent title="합류 요청">
          {asking && (
            <form
              className="flex flex-col gap-4 pb-1 pt-2"
              onSubmit={(event) => {
                event.preventDefault();
                join.mutate(
                  { teamId: asking.id, message: message.trim() || null },
                  {
                    onSuccess: () => {
                      toast(`${asking.name} 팀에 합류를 요청했어요`);
                      setAsking(null);
                    },
                  },
                );
              }}
            >
              <Text as="p" variant="body">
                {asking.name} 팀장이 수락하면 팀원이 돼요
              </Text>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="join-message">메시지(선택)</FieldLabel>
                  <Textarea
                    id="join-message"
                    value={message}
                    maxLength={MESSAGE_MAX}
                    rows={3}
                    onChange={(event) => setMessage(event.target.value)}
                  />
                </Field>
              </FieldGroup>
              {join.error && (
                <Text variant="caption" tone="destructive" role="alert">
                  {teamErrorMessage(
                    join.error,
                    '요청하지 못했어요. 다시 시도해 주세요',
                  )}
                </Text>
              )}
              <Button type="submit" size="lg" block disabled={join.isPending}>
                요청 보내기
              </Button>
            </form>
          )}
        </AdaptiveSheetContent>
      </Sheet>
    </>
  );
}

/** 내 팀: 머리 · 팀원 · 보낸 초대 · 합류 요청과 팀장 · 팀원의 일 */
function MyTeam({
  team,
  userId,
  requests,
  range,
  forming,
  activityId,
}: {
  team: Team;
  userId: string | null;
  requests: TeamInvitation[];
  range: string | null;
  forming: boolean;
  activityId: string;
}) {
  const actions = useTeamActions(team.id);
  const { cancel } = useInvitationActions();
  const leader = team.leaderId !== null && team.leaderId === userId;
  const others = team.members.filter((member) => member.userId !== userId);
  const full =
    team.maxMembers != null && team.members.length >= team.maxMembers;
  const [inviting, setInviting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [disbanding, setDisbanding] = useState(false);
  const [successor, setSuccessor] = useState('');
  const sent = team.invitations.filter(
    (item) => item.kind === 'INVITE' && item.status === 'PENDING',
  );

  return (
    <>
      <section className="flex flex-col gap-2">
        <div className="flex items-center gap-2 px-1">
          <Text as="h2" variant="title" className="min-w-0 flex-1 truncate">
            {team.name}
          </Text>
          {/* 수집한 활동의 팀은 늘 꾸리는 중이라 상태 대신 아래 팀 기록을 본다 */}
          {!team.selfRecorded && (
            <Badge
              variant={team.status === 'FORMING' ? 'muted' : 'mint'}
              size="sm"
            >
              {STATUS[team.status]}
            </Badge>
          )}
          {leader && team.editable && (
            <Button variant="plain" size="sm" onClick={() => setEditing(true)}>
              고치기
            </Button>
          )}
        </div>
        {team.intro && (
          <Text as="p" variant="body" className="whitespace-pre-line px-1">
            {team.intro}
          </Text>
        )}
        <Text as="p" variant="caption" tone="muted" className="px-1">
          {[
            `팀원 ${team.members.length}명`,
            range && `인원 ${range}`,
            team.origin === 'HOST' && '호스트가 나눈 팀',
          ]
            .filter(Boolean)
            .join(' · ')}
        </Text>
      </section>

      <Block title="팀원">
        <ItemGroup>
          {team.members.map((member) => {
            const me = member.userId === userId;
            const menu =
              leader && !me && team.editable
                ? [
                    {
                      label: '팀장 넘기기',
                      onSelect: () =>
                        actions.transfer.mutate(member.userId, {
                          onSuccess: () =>
                            toast(`${nameOf(member)}님에게 팀장을 넘겼어요`),
                          onError: failed('넘기지 못했어요'),
                        }),
                    },
                    {
                      label: '내보내기',
                      danger: true,
                      onSelect: () =>
                        actions.remove.mutate(
                          { userId: member.userId },
                          {
                            onSuccess: () =>
                              toast(`${nameOf(member)}님을 내보냈어요`),
                            onError: failed('내보내지 못했어요'),
                          },
                        ),
                    },
                  ]
                : [];
            // 그 팀원이 내게 건넨 명함(서버 #279 receivedCardId)
            const card = member.receivedCardId
              ? contactPath(member.receivedCardId)
              : null;
            return (
              <ListRow
                key={member.userId}
                media={avatarOf(member)}
                title={me ? `${nameOf(member)}(나)` : nameOf(member)}
                subtitle={member.handle ? `@${member.handle}` : undefined}
                trailing={
                  <span className="flex items-center gap-1">
                    {member.leader && (
                      <Badge variant="mint" size="sm">
                        팀장
                      </Badge>
                    )}
                    {card && (
                      <Button asChild variant="plain" size="sm">
                        <Link
                          href={card}
                          onNavigate={() => startNavigation(card)}
                        >
                          받은 명함
                        </Link>
                      </Button>
                    )}
                    {menu.length > 0 && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type="button"
                            variant="plain"
                            size="icon-sm"
                            aria-label={`${nameOf(member)} 더 보기`}
                          >
                            <Svg src={MORE_ICON} />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {menu.map((item) => (
                            <DropdownMenuItem
                              key={item.label}
                              className={
                                item.danger ? 'text-destructive' : undefined
                              }
                              onSelect={item.onSelect}
                            >
                              {item.label}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </span>
                }
              />
            );
          })}
          {sent.map((item) => (
            <ListRow
              key={item.id}
              media={avatarOf(item.user)}
              title={nameOf(item.user)}
              subtitle="초대함 · 답을 기다려요"
              trailing={
                leader ? (
                  <Button
                    variant="plain"
                    size="sm"
                    disabled={cancel.isPending}
                    onClick={() =>
                      cancel.mutate(item.id, {
                        onSuccess: () => toast('초대를 거뒀어요'),
                        onError: failed('거두지 못했어요'),
                      })
                    }
                  >
                    거두기
                  </Button>
                ) : undefined
              }
            />
          ))}
        </ItemGroup>
        {team.origin !== 'PRE_APPLY' && (
          <Text as="p" variant="caption" tone="muted" className="px-1">
            팀 화면에는 이름만 보여요. 연락처는 QR 교환이나 참가자 목록에서 나눠
            주세요
          </Text>
        )}
        {leader && team.editable && !full && (
          <Button variant="mint" onClick={() => setInviting(true)}>
            초대하기
          </Button>
        )}
      </Block>

      <MemberContacts members={others} />

      {team.selfRecorded && <TeamRecord team={team} leader={leader} />}

      {leader && requests.length > 0 && (
        <Block title="합류 요청">
          <InvitationList items={requests} kind="JOIN_REQUEST" />
        </Block>
      )}

      <div className="flex flex-col gap-2">
        {leader && team.status !== 'APPLIED' && others.length === 0 ? (
          <Button
            variant="outline"
            className="text-destructive"
            onClick={() => setDisbanding(true)}
          >
            팀 해체
          </Button>
        ) : (
          <Button
            variant="outline"
            className="text-destructive"
            onClick={() => {
              actions.remove.reset();
              setSuccessor(others[0]?.userId ?? '');
              setLeaving(true);
            }}
          >
            팀 나가기
          </Button>
        )}
        {!team.editable && team.origin === 'HOST' && !forming && (
          <Text as="p" variant="caption" tone="muted" className="px-1">
            팀을 바꾸려면 호스트에게 요청해 주세요
          </Text>
        )}
      </div>

      <Sheet open={editing} onOpenChange={setEditing}>
        <AdaptiveSheetContent title="팀 고치기">
          {editing && (
            <div className="pb-1 pt-2">
              <TeamForm
                initial={team}
                action="저장"
                pending={actions.update.isPending}
                error={
                  actions.update.error
                    ? teamErrorMessage(
                        actions.update.error,
                        '저장하지 못했어요. 다시 시도해 주세요',
                      )
                    : undefined
                }
                onSubmit={(body) =>
                  actions.update.mutate(body, {
                    onSuccess: () => {
                      toast('팀을 고쳤어요');
                      setEditing(false);
                    },
                  })
                }
              />
            </div>
          )}
        </AdaptiveSheetContent>
      </Sheet>

      <Sheet open={inviting} onOpenChange={setInviting}>
        <AdaptiveSheetContent title="초대하기" size="large">
          {inviting && (
            <InviteForm
              team={team}
              activityId={activityId}
              forming={forming && team.origin !== 'PRE_APPLY'}
              onDone={() => setInviting(false)}
            />
          )}
        </AdaptiveSheetContent>
      </Sheet>

      {/* 나가기: 팀장이면 넘길 사람을 고른다(계약 "팀장은 다른 팀원에게 팀장을 넘긴 뒤에야 나갈 수 있습니다") */}
      <Sheet open={leaving} onOpenChange={setLeaving}>
        <AdaptiveSheetContent title="팀 나가기">
          {leaving && (
            <form
              className="flex flex-col gap-4 pb-1 pt-2"
              onSubmit={(event) => {
                event.preventDefault();
                actions.remove.mutate(
                  {
                    userId: userId ?? '',
                    successor: leader ? successor : undefined,
                  },
                  {
                    onSuccess: () => {
                      toast(`${team.name} 팀에서 나왔어요`);
                      setLeaving(false);
                    },
                  },
                );
              }}
            >
              <Text as="p" variant="body" tone="muted">
                {team.status === 'APPLIED'
                  ? '나가면 내 신청만 취소되고 팀은 그대로예요'
                  : team.selfRecorded
                    ? '나가면 이 팀의 팀원이 아니에요. 내 활동 기록은 그대로예요'
                    : team.origin === 'PRE_APPLY'
                      ? '나가면 이 팀의 팀원이 아니에요'
                      : '나가도 활동 참가는 그대로예요'}
              </Text>
              {leader && others.length > 0 && (
                <>
                  <Text
                    as="p"
                    variant="body"
                    weight="semibold"
                    className="mx-1"
                  >
                    팀장을 넘길 사람
                  </Text>
                  <RadioGroup
                    aria-label="팀장을 넘길 사람"
                    value={successor}
                    onValueChange={setSuccessor}
                    className="grid gap-0 overflow-hidden rounded-md bg-card dark:bg-transparent dark:border dark:border-border [&>label+label]:border-t [&>label+label]:border-border"
                  >
                    {others.map((member) => (
                      <label
                        key={member.userId}
                        className="flex min-h-11 cursor-pointer items-center gap-3 px-4 py-2 has-[:focus-visible]:bg-accent/60"
                      >
                        {avatarOf(member)}
                        <Text as="span" variant="bodyLarge" className="flex-1">
                          {nameOf(member)}
                        </Text>
                        <RadioGroupItem value={member.userId} />
                      </label>
                    ))}
                  </RadioGroup>
                </>
              )}
              {actions.remove.error && (
                <Text variant="caption" tone="destructive" role="alert">
                  {teamErrorMessage(
                    actions.remove.error,
                    '나가지 못했어요. 다시 시도해 주세요',
                  )}
                </Text>
              )}
              <Button
                type="submit"
                variant="destructive-fill"
                size="lg"
                block
                disabled={
                  actions.remove.isPending ||
                  (leader && others.length > 0 && !successor)
                }
              >
                나가기
              </Button>
            </form>
          )}
        </AdaptiveSheetContent>
      </Sheet>

      <ConfirmDialog
        open={disbanding}
        onOpenChange={setDisbanding}
        title={`${team.name} 팀을 해체할까요`}
        message="보낸 초대도 함께 사라져요"
        action="해체하기"
        variant="destructive-fill"
        pending={actions.disband.isPending}
        error={
          actions.disband.error
            ? teamErrorMessage(
                actions.disband.error,
                '해체하지 못했어요. 다시 시도해 주세요',
              )
            : undefined
        }
        onConfirm={() =>
          actions.disband.mutate(undefined, {
            onSuccess: () => {
              toast(`${team.name} 팀을 해체했어요`);
              setDisbanding(false);
            },
          })
        }
      />
    </>
  );
}

/**
 * 초대하기: 지원 전 팀은 서로 명함을 주고받은 사람(받은 명함 가운데 나도 명함을 준 사람), 활동 안 팀은 팀이 없는 참가자에서 고르거나
 * 핸들을 넣고, 메시지(선택, 300자)와 함께 보낸다. 조건이 안 맞으면 서버가 409 NOT_CONNECTED 등으로 알린다
 */
function InviteForm({
  team,
  activityId,
  forming,
  onDone,
}: {
  team: Team;
  activityId: string;
  forming: boolean;
  onDone: () => void;
}) {
  const { invite } = useTeamActions(team.id);
  const cards = useReceivedCards({ enabled: !forming });
  const candidates = useTeamCandidates(activityId, { enabled: forming });
  const [handle, setHandle] = useState('');
  const [message, setMessage] = useState('');
  const taken = new Set([
    ...team.members.map((member) => member.handle),
    ...team.invitations.map((item) => item.user.handle),
  ]);
  const options: { handle: string; name: string; imageUrl: string | null }[] =
    forming
      ? (candidates.data ?? []).flatMap((person) =>
          !person.teamId && person.handle && !taken.has(person.handle)
            ? [
                {
                  handle: person.handle,
                  name: nameOf(person),
                  imageUrl: person.imageUrl,
                },
              ]
            : [],
        )
      : (cards.data ?? []).flatMap((card) =>
          card.givenCard &&
          card.profile.handle &&
          !taken.has(card.profile.handle)
            ? [
                {
                  handle: card.profile.handle,
                  name: card.profile.name,
                  imageUrl: card.profile.imageUrl,
                },
              ]
            : [],
        );
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const target = handle.trim().replace(/^@/, '');
    if (!target || invite.isPending) return;
    invite.mutate(
      { handle: target, message: message.trim() || null },
      {
        onSuccess: (sent) => {
          toast(`${nameOf(sent.user)}님을 초대했어요`);
          onDone();
        },
      },
    );
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4 pb-1 pt-2">
      <Text as="p" variant="body" tone="muted">
        {forming
          ? '같은 활동의 확정된 참가자를 초대해요. 상대가 수락하면 팀원이 돼요'
          : '서로 명함을 주고받았거나 참가자 목록에서 서로 보이는 사람을 초대해요. 상대가 수락하면 팀원이 돼요'}
      </Text>
      {options.length > 0 && (
        <RadioGroup
          aria-label="초대할 사람"
          value={handle}
          onValueChange={setHandle}
          className="grid gap-0 overflow-hidden rounded-md bg-card dark:bg-transparent dark:border dark:border-border [&>label+label]:border-t [&>label+label]:border-border"
        >
          {options.map((option) => (
            <label
              key={option.handle}
              className="flex min-h-11 cursor-pointer items-center gap-3 px-4 py-2 has-[:focus-visible]:bg-accent/60"
            >
              <Avatar
                size="sm"
                src={option.imageUrl ?? undefined}
                fallback={option.name.slice(0, 1)}
              />
              <span className="flex min-w-0 flex-1 flex-col">
                <Text as="span" variant="bodyLarge" truncate>
                  {option.name}
                </Text>
                <Text as="span" variant="caption" tone="muted">
                  @{option.handle}
                </Text>
              </span>
              <RadioGroupItem value={option.handle} />
            </label>
          ))}
        </RadioGroup>
      )}
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="invite-handle">핸들</FieldLabel>
          <Input
            id="invite-handle"
            value={handle}
            autoCapitalize="none"
            autoCorrect="off"
            placeholder="목록에 없으면 핸들을 넣어 주세요"
            onChange={(event) => setHandle(event.target.value.toLowerCase())}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="invite-message">메시지(선택)</FieldLabel>
          <Textarea
            id="invite-message"
            value={message}
            maxLength={MESSAGE_MAX}
            rows={3}
            onChange={(event) => setMessage(event.target.value)}
          />
        </Field>
      </FieldGroup>
      {invite.error && (
        <Text variant="caption" tone="destructive" role="alert">
          {teamErrorMessage(
            invite.error,
            '초대하지 못했어요. 다시 시도해 주세요',
          )}
        </Text>
      )}
      <Button
        type="submit"
        size="lg"
        block
        disabled={!handle.trim() || invite.isPending}
        aria-busy={invite.isPending || undefined}
      >
        초대 보내기
      </Button>
    </form>
  );
}
