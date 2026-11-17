'use client';

import { useState, type FormEvent } from 'react';
import {
  Button,
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  Input,
  Segmented,
  Sheet,
  Skeleton,
  Switch,
  Text,
  toast,
} from '@dearby/design-system';
import type { ActivityRecord } from '@/entities/activity';
import {
  APPLY_MODE_LABEL,
  teamErrorMessage,
  useSaveTeamSettings,
  useTeamSettings,
  type TeamApplyMode,
  type TeamSettings,
} from '@/entities/team';
import { AdaptiveSheetContent, LoadError } from '@/shared/ui';
import type { ActivityHost } from '../model/activity-host';

/** 팀 인원 한도(서버 1~50) */
const MEMBERS_MAX = 50;
const MODES: TeamApplyMode[] = ['INDIVIDUAL', 'EITHER', 'TEAM'];

/**
 * 팀 설정(계약 02 "## 팀"의 "지원 방식", 서버 team.md "팀 설정", PUT …/team-settings): 지원 방식(개인 · 개인 또는 팀 · 팀)과
 * 활동 안 팀 꾸리기(계약 "활동 안에서 팀 꾸리기")와 그 기간(비우면 활동 기간), 팀을 받거나 활동 안 팀 꾸리기를 켜면 팀 인원의 최소 · 최대(1~50, 최소 ≤ 최대).
 * 활동 고치기와 따로 저장한다(통째로 바꾸기)
 */
export function TeamSettingsSheet({
  activity,
  host,
}: {
  activity: ActivityRecord;
  host: ActivityHost;
}) {
  return (
    <Sheet open={host.teamSetting} onOpenChange={host.setTeamSetting}>
      <AdaptiveSheetContent title="팀 설정">
        {host.teamSetting && (
          <TeamSettingsBody
            activityId={activity.id}
            onDone={() => host.setTeamSetting(false)}
          />
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}

function TeamSettingsBody({
  activityId,
  onDone,
}: {
  activityId: string;
  onDone: () => void;
}) {
  const settings = useTeamSettings(activityId);
  if (settings.isError && !settings.data)
    return (
      <LoadError
        message="팀 설정을 불러오지 못했어요"
        onRetry={() => void settings.refetch()}
      />
    );
  if (!settings.data)
    return <Skeleton className="mt-2 h-[200px] w-full rounded-xl" />;
  return (
    <TeamSettingsForm
      activityId={activityId}
      settings={settings.data}
      onDone={onDone}
    />
  );
}

/** 인원 칸의 문제: 비었거나 1~50이 아님 */
const countProblem = (value: string) => {
  if (value.trim() === '') return '인원을 넣어 주세요';
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 && number <= MEMBERS_MAX
    ? null
    : `1~${MEMBERS_MAX}명으로 넣어 주세요`;
};

function TeamSettingsForm({
  activityId,
  settings,
  onDone,
}: {
  activityId: string;
  settings: TeamSettings;
  onDone: () => void;
}) {
  const save = useSaveTeamSettings(activityId);
  const [mode, setMode] = useState<TeamApplyMode>(settings.applyMode);
  const [min, setMin] = useState(String(settings.minMembers ?? 2));
  const [max, setMax] = useState(String(settings.maxMembers ?? 4));
  const [tried, setTried] = useState(false);
  const [inActivity, setInActivity] = useState(settings.inActivity);
  const [from, setFrom] = useState(settings.formation.from?.date ?? '');
  const [to, setTo] = useState(settings.formation.to?.date ?? '');
  const teams = mode !== 'INDIVIDUAL';
  // 활동 안 팀 꾸리기를 켜면 개인 지원이어도 인원이 필요하다
  const needsCount = teams || inActivity;
  const periodProblem =
    inActivity && from && to && to < from
      ? '끝나는 날은 시작하는 날보다 빠를 수 없어요'
      : null;
  const minProblem = needsCount ? countProblem(min) : null;
  const maxProblem = needsCount
    ? (countProblem(max) ??
      (!minProblem && Number(max) < Number(min)
        ? '최대는 최소보다 작을 수 없어요'
        : null))
    : null;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (minProblem || maxProblem || periodProblem || save.isPending) return;
    save.mutate(
      {
        applyMode: mode,
        minMembers: needsCount ? Number(min) : null,
        maxMembers: needsCount ? Number(max) : null,
        inActivity,
        // 비운 쪽은 서버가 활동 기간의 그 끝으로 본다. 시각은 두지 않는다(시작은 그날 00:00, 끝은 23:59)
        formation: inActivity
          ? {
              from: from ? { date: from, time: null } : null,
              to: to ? { date: to, time: null } : null,
            }
          : settings.formation,
      },
      {
        onSuccess: () => {
          toast('팀 설정을 저장했어요');
          onDone();
        },
      },
    );
  };

  const countField = (
    id: string,
    label: string,
    value: string,
    onChange: (value: string) => void,
    problem: string | null,
  ) => (
    <Field
      orientation="horizontal"
      data-invalid={(tried && problem) || undefined}
    >
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="flex items-center gap-1">
        <Input
          id={id}
          type="number"
          inputMode="numeric"
          min={1}
          max={MEMBERS_MAX}
          value={value}
          aria-invalid={(tried && !!problem) || undefined}
          aria-describedby={tried && problem ? `${id}-error` : undefined}
          onChange={(event) => onChange(event.target.value)}
          className="w-20 text-right [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        <Text as="span" variant="body" tone="muted">
          명
        </Text>
      </div>
      {tried && problem && (
        <FieldError id={`${id}-error`}>{problem}</FieldError>
      )}
    </Field>
  );

  return (
    <form
      onSubmit={submit}
      noValidate
      className="flex flex-col gap-4 pb-1 pt-2"
    >
      <div className="flex flex-col gap-2">
        <Text as="p" variant="body" weight="semibold" className="mx-1">
          지원 방식
        </Text>
        <Segmented
          label="지원 방식"
          items={MODES}
          value={mode}
          onChange={setMode}
          labels={APPLY_MODE_LABEL}
        />
        <Text as="p" variant="caption" tone="muted" className="mx-1">
          {mode === 'INDIVIDUAL'
            ? '한 사람씩 지원해요'
            : mode === 'TEAM'
              ? '팀으로만 지원해요. 팀장이 팀원과 함께 지원해요'
              : '팀으로 와도 되고 혼자 와도 돼요'}
        </Text>
      </div>
      {needsCount && (
        <FieldGroup>
          {countField('team-min', '최소 인원', min, setMin, minProblem)}
          {countField('team-max', '최대 인원', max, setMax, maxProblem)}
        </FieldGroup>
      )}
      <div className="flex flex-col gap-2">
        <label className="flex min-h-11 items-center gap-3 rounded-md bg-card dark:bg-transparent dark:border dark:border-border px-4 py-2">
          <span className="flex min-w-0 flex-1 flex-col">
            <Text as="span" variant="bodyLarge">
              활동 안에서 팀 꾸리기
            </Text>
            <Text as="span" variant="caption" tone="muted">
              확정된 참가자끼리 기간 안에 팀을 꾸려요
            </Text>
          </span>
          <Switch checked={inActivity} onCheckedChange={setInActivity} />
        </label>
        {inActivity && (
          <FieldGroup>
            <Field orientation="horizontal">
              <FieldLabel htmlFor="formation-from">시작</FieldLabel>
              <Input
                id="formation-from"
                type="date"
                value={from}
                onChange={(event) => setFrom(event.target.value)}
                className="w-40"
              />
            </Field>
            <Field
              orientation="horizontal"
              data-invalid={(tried && periodProblem) || undefined}
            >
              <FieldLabel htmlFor="formation-to">끝</FieldLabel>
              <Input
                id="formation-to"
                type="date"
                value={to}
                aria-invalid={(tried && !!periodProblem) || undefined}
                onChange={(event) => setTo(event.target.value)}
                className="w-40"
              />
              {tried && periodProblem && (
                <FieldError>{periodProblem}</FieldError>
              )}
            </Field>
          </FieldGroup>
        )}
        {inActivity && (
          <Text as="p" variant="caption" tone="muted" className="mx-1">
            비우면 활동 시작부터 끝까지예요
          </Text>
        )}
      </div>
      {teams && (
        <Text as="p" variant="caption" tone="muted">
          정원은 사람 수로 세요. 팀이 승인되면 팀원 모두가 확정돼요
        </Text>
      )}
      {save.error && (
        <Text variant="caption" tone="destructive" role="alert">
          {teamErrorMessage(
            save.error,
            '저장하지 못했어요. 다시 시도해 주세요',
          )}
        </Text>
      )}
      <Button
        type="submit"
        size="lg"
        block
        disabled={save.isPending}
        aria-busy={save.isPending || undefined}
      >
        저장
      </Button>
    </form>
  );
}
