'use client';

import { useState, type FormEvent } from 'react';
import {
  Avatar,
  Badge,
  Button,
  Checkbox,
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
  Text,
  toast,
} from '@dearby/design-system';
import {
  teamErrorMessage,
  useActivityTeams,
  useHostTeamActions,
  useTeamCandidates,
  useTeamSettings,
  type Team,
  type TeamCandidate,
} from '@/entities/team';
import { ApiError } from '@/shared/api';
import {
  AdaptiveSheetContent,
  ConfirmDialog,
  LoadError,
  MORE_ICON,
  NativeSelect,
} from '@/shared/ui';
import { TeamsManagerSkeleton } from './skeletons';

type Person = {
  userId: string;
  handle: string | null;
  name: string | null;
  imageUrl: string | null;
};
const nameOf = (person: Person) => person.name ?? person.handle ?? '이름 없음';
const avatarOf = (person: Person) => (
  <Avatar
    size="sm"
    src={person.imageUrl ?? undefined}
    fallback={nameOf(person).slice(0, 1)}
  />
);

const SIZE_WARNING = {
  BELOW_MIN: '최소 인원보다 적어요',
  ABOVE_MAX: '최대 인원보다 많아요',
} as const;

/** 줄 끝 ⋯ 하나(이름에 누구의 메뉴인지 넣는다) */
function RowMenu({
  label,
  items,
}: {
  label: string;
  items: { label: string; danger?: boolean; onSelect: () => void }[];
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="plain" size="icon-sm" aria-label={label}>
          <Svg src={MORE_ICON} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {items.map((item) => (
          <DropdownMenuItem
            key={item.label}
            className={item.danger ? 'text-destructive' : undefined}
            onSelect={item.onSelect}
          >
            {item.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * 호스트가 팀을 나누기(계약 02 "호스트가 팀을 나누기", 서버 team.md, participant.decide): 팀마다 묶음(이름 · 인원 · 인원 범위 경고 · 팀장 배지),
 * 아래 "아직 팀이 없는 사람". 참가자의 수락 없이 바로 바뀌고 배정되거나 옮겨진 사람에게는 서버가 알린다.
 * 팀 만들기(이름 · 팀원 고르기 · 팀장, 팀장 없이도 된다), 사람마다 ⋯(팀장으로 정하기 · 다른 팀으로 옮기기 · 팀에서 빼기, 팀이 없으면 팀에 넣기),
 * 팀마다 ⋯(이름 바꾸기 · 팀장 비우기 · 해체). 인원 범위를 벗어나도 막지 않고 경고만 보인다(계약 "알려 주되 막지는 않습니다")
 */
export function TeamsManager({ activityId }: { activityId: string }) {
  const teams = useActivityTeams(activityId);
  const candidates = useTeamCandidates(activityId);
  const settings = useTeamSettings(activityId);
  const actions = useHostTeamActions(activityId);
  const [creating, setCreating] = useState(false);
  const [moving, setMoving] = useState<{
    person: Person;
    from: Team | null;
  } | null>(null);
  const [renaming, setRenaming] = useState<Team | null>(null);
  const [disbanding, setDisbanding] = useState<Team | null>(null);

  const failed = (fallback: string) => (error: unknown) =>
    toast.error(teamErrorMessage(error, fallback));
  const forbidden =
    teams.error instanceof ApiError && teams.error.status === 403;

  if (forbidden)
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>참여자를 정할 수 있는 사람만 열 수 있어요</EmptyTitle>
        </EmptyHeader>
      </Empty>
    );
  if (
    (teams.isError && !teams.data) ||
    (candidates.isError && !candidates.data)
  )
    return (
      <LoadError
        message="팀을 불러오지 못했어요"
        onRetry={() => {
          void teams.refetch();
          void candidates.refetch();
        }}
      />
    );
  if (!teams.data || !candidates.data) return <TeamsManagerSkeleton />;

  const list = teams.data;
  const loose = candidates.data.filter((person) => !person.teamId);
  const range =
    settings.data?.minMembers != null && settings.data.maxMembers != null
      ? `팀 인원 ${settings.data.minMembers}~${settings.data.maxMembers}명`
      : null;

  return (
    <div className="flex flex-col gap-5 pt-2">
      <div className="flex items-center gap-3">
        <Text as="p" variant="body" tone="muted" className="flex-1">
          {[`팀 ${list.length}개`, range].filter(Boolean).join(' · ')}
        </Text>
        <Button
          variant="mint"
          size="sm"
          disabled={loose.length === 0 && list.length === 0}
          onClick={() => setCreating(true)}
        >
          팀 만들기
        </Button>
      </div>
      {list.length === 0 && (
        <Text as="p" variant="body" tone="muted" className="py-6 text-center">
          아직 팀이 없어요. 확정된 참가자로 팀을 만들어 주세요
        </Text>
      )}
      {list.map((team) => {
        const headId = `team-${team.id}`;
        return (
          <section
            key={team.id}
            aria-labelledby={headId}
            className="flex flex-col gap-2"
          >
            <div className="flex min-h-9 items-center gap-2 px-1">
              <Text id={headId} variant="rowTitle" className="min-w-0 flex-1">
                {team.name}{' '}
                <Text as="span" variant="body" tone="muted">
                  {team.members.length}명
                </Text>
              </Text>
              {team.sizeWarning && (
                <Badge variant="destructive" size="sm">
                  {SIZE_WARNING[team.sizeWarning]}
                </Badge>
              )}
              <RowMenu
                label={`${team.name} 더 보기`}
                items={[
                  { label: '이름 바꾸기', onSelect: () => setRenaming(team) },
                  ...(team.leaderId
                    ? [
                        {
                          label: '팀장 비우기',
                          onSelect: () =>
                            actions.leader.mutate(
                              { teamId: team.id, userId: null },
                              {
                                onSuccess: () =>
                                  toast(`${team.name} 팀의 팀장을 비웠어요`),
                                onError: failed('바꾸지 못했어요'),
                              },
                            ),
                        },
                      ]
                    : []),
                  ...(team.status !== 'APPLIED'
                    ? [
                        {
                          label: '팀 해체',
                          danger: true,
                          onSelect: () => setDisbanding(team),
                        },
                      ]
                    : []),
                ]}
              />
            </div>
            {team.intro && (
              <Text as="p" variant="caption" tone="muted" className="px-1">
                {team.intro}
              </Text>
            )}
            <ItemGroup>
              {team.members.length === 0 ? (
                <ListRow title="팀원이 없어요" />
              ) : (
                team.members.map((member) => (
                  <ListRow
                    key={member.userId}
                    media={avatarOf(member)}
                    title={nameOf(member)}
                    subtitle={member.handle ? `@${member.handle}` : undefined}
                    trailing={
                      <span className="flex items-center gap-1">
                        {member.leader && (
                          <Badge variant="mint" size="sm">
                            팀장
                          </Badge>
                        )}
                        <RowMenu
                          label={`${nameOf(member)} 더 보기`}
                          items={[
                            ...(!member.leader
                              ? [
                                  {
                                    label: '팀장으로 정하기',
                                    onSelect: () =>
                                      actions.leader.mutate(
                                        {
                                          teamId: team.id,
                                          userId: member.userId,
                                        },
                                        {
                                          onSuccess: () =>
                                            toast(
                                              `${nameOf(member)}님을 팀장으로 정했어요`,
                                            ),
                                          onError: failed('바꾸지 못했어요'),
                                        },
                                      ),
                                  },
                                ]
                              : []),
                            {
                              label: '다른 팀으로 옮기기',
                              onSelect: () =>
                                setMoving({ person: member, from: team }),
                            },
                            {
                              label: '팀에서 빼기',
                              danger: true,
                              onSelect: () =>
                                actions.remove.mutate(
                                  { teamId: team.id, userId: member.userId },
                                  {
                                    onSuccess: () =>
                                      toast(
                                        `${nameOf(member)}님을 ${team.name} 팀에서 뺐어요`,
                                      ),
                                    onError: failed('빼지 못했어요'),
                                  },
                                ),
                            },
                          ]}
                        />
                      </span>
                    }
                  />
                ))
              )}
            </ItemGroup>
          </section>
        );
      })}
      <section aria-labelledby="loose-head" className="flex flex-col gap-2">
        <Text id="loose-head" variant="rowTitle" className="px-1">
          아직 팀이 없는 사람{' '}
          <Text as="span" variant="body" tone="muted">
            {loose.length}명
          </Text>
        </Text>
        {loose.length === 0 ? (
          <Text as="p" variant="body" tone="muted" className="px-1">
            확정된 참가자가 모두 팀에 들어 있어요
          </Text>
        ) : (
          <ItemGroup>
            {loose.map((person) => (
              <ListRow
                key={person.userId}
                media={avatarOf(person)}
                title={nameOf(person)}
                subtitle={
                  [
                    person.handle && `@${person.handle}`,
                    person.optedOut && '초대 받지 않기',
                  ]
                    .filter(Boolean)
                    .join(' · ') || undefined
                }
                trailing={
                  <Button
                    variant="plain"
                    size="sm"
                    disabled={list.length === 0}
                    onClick={() => setMoving({ person, from: null })}
                  >
                    팀에 넣기
                  </Button>
                }
              />
            ))}
          </ItemGroup>
        )}
      </section>

      <Sheet open={creating} onOpenChange={setCreating}>
        <AdaptiveSheetContent title="팀 만들기" size="large">
          {creating && (
            <CreateTeamForm
              people={candidates.data}
              pending={actions.create.isPending}
              error={
                actions.create.error
                  ? teamErrorMessage(
                      actions.create.error,
                      '만들지 못했어요. 다시 시도해 주세요',
                    )
                  : undefined
              }
              onSubmit={(body) =>
                actions.create.mutate(body, {
                  onSuccess: (team) => {
                    toast(`${team.name} 팀을 만들었어요`);
                    setCreating(false);
                  },
                })
              }
            />
          )}
        </AdaptiveSheetContent>
      </Sheet>

      <Sheet
        open={moving !== null}
        onOpenChange={(open) => !open && setMoving(null)}
      >
        <AdaptiveSheetContent
          title={moving?.from ? '다른 팀으로 옮기기' : '팀에 넣기'}
        >
          {moving && (
            <MoveForm
              person={moving.person}
              teams={list.filter((team) => team.id !== moving.from?.id)}
              pending={actions.put.isPending}
              onSubmit={(team) =>
                actions.put.mutate(
                  { teamId: team.id, userId: moving.person.userId },
                  {
                    onSuccess: () => {
                      toast(
                        `${nameOf(moving.person)}님을 ${team.name} 팀에 넣었어요`,
                      );
                      setMoving(null);
                    },
                    onError: failed('옮기지 못했어요. 다시 시도해 주세요'),
                  },
                )
              }
            />
          )}
        </AdaptiveSheetContent>
      </Sheet>

      <Sheet
        open={renaming !== null}
        onOpenChange={(open) => !open && setRenaming(null)}
      >
        <AdaptiveSheetContent title="팀 이름 바꾸기">
          {renaming && (
            <RenameForm
              team={renaming}
              pending={actions.rename.isPending}
              onSubmit={(name, intro) =>
                actions.rename.mutate(
                  { teamId: renaming.id, name, intro },
                  {
                    onSuccess: () => {
                      toast('팀 이름을 바꿨어요');
                      setRenaming(null);
                    },
                    onError: failed('바꾸지 못했어요. 다시 시도해 주세요'),
                  },
                )
              }
            />
          )}
        </AdaptiveSheetContent>
      </Sheet>

      <ConfirmDialog
        open={disbanding !== null}
        onOpenChange={(open) => !open && setDisbanding(null)}
        title={`${disbanding?.name ?? ''} 팀을 해체할까요`}
        message="팀원은 팀이 없는 사람이 되고 참가는 그대로예요"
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
          disbanding &&
          actions.disband.mutate(disbanding.id, {
            onSuccess: () => {
              toast(`${disbanding.name} 팀을 해체했어요`);
              setDisbanding(null);
            },
          })
        }
      />
    </div>
  );
}

/** 팀 이름(30자) · 소개(300자) 칸 */
function NameFields({
  name,
  intro,
  onName,
  onIntro,
}: {
  name: string;
  intro: string;
  onName: (value: string) => void;
  onIntro: (value: string) => void;
}) {
  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor="team-name">팀 이름</FieldLabel>
        <Input
          id="team-name"
          value={name}
          maxLength={30}
          onChange={(event) => onName(event.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="team-intro">소개(선택)</FieldLabel>
        <Input
          id="team-intro"
          value={intro}
          maxLength={300}
          onChange={(event) => onIntro(event.target.value)}
        />
      </Field>
    </FieldGroup>
  );
}

/** 팀 만들기: 이름 · 소개, 팀원(확정된 참가자, 다른 팀에 있으면 옮겨진다), 팀장(고른 팀원 가운데 하나 또는 없음) */
function CreateTeamForm({
  people,
  pending,
  error,
  onSubmit,
}: {
  people: TeamCandidate[];
  pending: boolean;
  error?: string;
  onSubmit: (body: {
    name: string;
    intro: string | null;
    leaderId: string | null;
    memberIds: string[];
  }) => void;
}) {
  const [name, setName] = useState('');
  const [intro, setIntro] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [leader, setLeader] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || pending) return;
    onSubmit({
      name: name.trim(),
      intro: intro.trim() || null,
      leaderId: picked.includes(leader) ? leader : null,
      memberIds: picked,
    });
  };
  // 팀이 없는 사람 먼저
  const sorted = [...people].sort(
    (a, b) => Number(Boolean(a.teamId)) - Number(Boolean(b.teamId)),
  );
  return (
    <form onSubmit={submit} className="flex flex-col gap-4 pb-1 pt-2">
      <NameFields
        name={name}
        intro={intro}
        onName={setName}
        onIntro={setIntro}
      />
      <Text as="p" variant="body" weight="semibold" className="mx-1">
        팀원
      </Text>
      <ItemGroup aria-label="팀원 고르기">
        {sorted.map((person) => (
          <ListRow
            key={person.userId}
            media={avatarOf(person)}
            title={nameOf(person)}
            subtitle={
              person.teamName
                ? `지금 ${person.teamName} 팀 · 옮겨져요`
                : undefined
            }
            selected={picked.includes(person.userId)}
            trailing={
              <Checkbox
                className="size-6"
                aria-label={`${nameOf(person)} 고르기`}
                checked={picked.includes(person.userId)}
                onCheckedChange={() =>
                  setPicked((current) =>
                    current.includes(person.userId)
                      ? current.filter((id) => id !== person.userId)
                      : [...current, person.userId],
                  )
                }
              />
            }
          />
        ))}
      </ItemGroup>
      {picked.length > 0 && (
        <Field orientation="horizontal">
          <FieldLabel htmlFor="team-leader">팀장</FieldLabel>
          <NativeSelect
            id="team-leader"
            value={leader}
            onChange={(event) => setLeader(event.target.value)}
          >
            <option value="">없음(호스트가 팀을 고친다)</option>
            {picked.map((id) => {
              const person = people.find((item) => item.userId === id);
              return (
                <option key={id} value={id}>
                  {person ? nameOf(person) : id}
                </option>
              );
            })}
          </NativeSelect>
        </Field>
      )}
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
        만들기
      </Button>
    </form>
  );
}

/** 팀 고르기(넣기 · 옮기기) */
function MoveForm({
  person,
  teams,
  pending,
  onSubmit,
}: {
  person: Person;
  teams: Team[];
  pending: boolean;
  onSubmit: (team: Team) => void;
}) {
  const [teamId, setTeamId] = useState('');
  const team = teams.find((item) => item.id === teamId);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (team && !pending) onSubmit(team);
      }}
      className="flex flex-col gap-4 pb-1 pt-2"
    >
      <Text as="p" variant="body" tone="muted">
        {nameOf(person)}님을 넣을 팀을 골라 주세요. 바로 바뀌고 본인에게 알려요
      </Text>
      {teams.length === 0 ? (
        <Text as="p" variant="body" tone="muted">
          옮길 수 있는 팀이 없어요
        </Text>
      ) : (
        <RadioGroup
          aria-label="팀"
          value={teamId}
          onValueChange={setTeamId}
          className="grid gap-0 overflow-hidden rounded-md bg-card dark:bg-transparent dark:border dark:border-border [&>label+label]:border-t [&>label+label]:border-border"
        >
          {teams.map((item) => (
            <label
              key={item.id}
              className="flex min-h-11 cursor-pointer items-center gap-3 px-4 py-2 has-[:focus-visible]:bg-accent/60"
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <Text as="span" variant="bodyLarge" truncate>
                  {item.name}
                </Text>
                <Text as="span" variant="caption" tone="muted">
                  {item.members.length}명
                  {item.maxMembers != null && ` / 최대 ${item.maxMembers}명`}
                </Text>
              </span>
              <RadioGroupItem value={item.id} />
            </label>
          ))}
        </RadioGroup>
      )}
      <Button
        type="submit"
        size="lg"
        block
        disabled={!team || pending}
        aria-busy={pending || undefined}
      >
        넣기
      </Button>
    </form>
  );
}

/** 팀 이름 · 소개 바꾸기 */
function RenameForm({
  team,
  pending,
  onSubmit,
}: {
  team: Team;
  pending: boolean;
  onSubmit: (name: string, intro: string | null) => void;
}) {
  const [name, setName] = useState(team.name);
  const [intro, setIntro] = useState(team.intro ?? '');
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (name.trim() && !pending)
          onSubmit(name.trim(), intro.trim() || null);
      }}
      className="flex flex-col gap-4 pb-1 pt-2"
    >
      <NameFields
        name={name}
        intro={intro}
        onName={setName}
        onIntro={setIntro}
      />
      <Button
        type="submit"
        size="lg"
        block
        disabled={!name.trim() || pending}
        aria-busy={pending || undefined}
      >
        저장
      </Button>
    </form>
  );
}
