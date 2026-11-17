'use client';

import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  Icon,
  Input,
  ItemGroup,
  ListRow,
  Text,
  Textarea,
} from '@dearby/design-system';
import { joinsInApp, type JoinMode } from '@/entities/activity';
import { NativeSelect } from '@/shared/ui';
import { MODE_NAMES, targetText } from '../lib/edit-body';
import {
  PHASE_NAMES,
  periodText,
  recruitText,
  sortedSchedules,
  whenText,
  type Phase,
} from '../lib/schedule';
import type { EditActivityForm as Form } from '../model/edit-form';
import { CountField, JOIN_MODES } from './ActivityForm';
import { GroupSheet } from './GroupSheet';
import { RecruitmentSheet } from './RecruitmentSheet';
import { ScheduleSheet } from './ScheduleSheet';

/** 구분은 활동마다 5개까지(서버) */
const GROUP_MAX = 5;

/** 소개 칸: 줄마다 한 항목인 목록 셋과 한 줄 둘 */
const LISTS = [
  ['eligibility', '필수 자격', '한 줄에 하나씩'],
  ['preferredEligibility', '우대 자격', '한 줄에 하나씩'],
  ['benefits', '혜택', '한 줄에 하나씩, 10개까지'],
] as const;

/**
 * 활동 고치기 폼(PUT /v1/activities/{id}): 소속 줄 → 이름 → 일정(선발 과정 맨 위가 모집 줄. 행 앞에 붙인 트랙) → 활동 기간(읽기만) →
 * 장소 → 구분(이름 · 방식 · 트랙) → 소개(자격 · 참여비 · 혜택 · 공식 안내, 프로그램 소개는 프로그램 수정) → 참여.
 * 반복 일정의 "전체" 고치기와 "이 날부터 나누기"로 생긴 새 일정의 시각 · 요일 바꾸기도 여기 일정 시트에서 한다.
 * 글자 날짜만 있는 일정("12월 중")은 이 화면에서 고치지 않고 그대로 둔다
 */
export function EditActivityForm({
  id,
  form,
  owner,
  programLink,
}: {
  id: string;
  form: Form;
  /** 맨 위 소속 줄(프로그램 썸네일과 이름) */
  owner: React.ReactNode;
  /** 프로그램 소개를 고치러 가는 줄(프로그램을 고칠 수 있을 때만) */
  programLink?: React.ReactNode;
}) {
  const { values, set } = form;
  const inApp = joinsInApp(values);
  const schedules = sortedSchedules(values.schedules);
  const stages = form.activity.selectionStages ?? [];
  return (
    <>
      <form id={id} onSubmit={form.submit} className="flex flex-col gap-6 pt-2">
        {owner}

        <FieldGroup>
          <Field>
            <FieldLabel htmlFor={`${id}-name`}>활동 이름</FieldLabel>
            <Input
              id={`${id}-name`}
              value={values.name}
              onChange={(event) => set('name', event.target.value)}
              maxLength={100}
              required
              autoComplete="off"
            />
          </Field>
        </FieldGroup>

        <FieldSet className="min-w-0">
          <FieldLegend>일정</FieldLegend>
          <FieldDescription>
            반복 일정을 고치면 앞으로의 모든 회차가 바뀌어요. 하루만 바꾸거나
            취소하려면 ⋯ › 일정 바꾸기에서 해요
          </FieldDescription>
          <div className="flex flex-col gap-3">
            {(Object.keys(PHASE_NAMES) as Phase[]).map((phase) => (
              <ItemGroup key={phase} aria-label={PHASE_NAMES[phase]}>
                {phase === 'SELECTION' && (
                  <ListRow
                    title="모집"
                    subtitle={
                      recruitText(values.recruitFrom, values.recruitTo) ||
                      '선택'
                    }
                    trailing={<Icon name="chevronRight" className="size-4" />}
                    onClick={() => form.setRecruiting(true)}
                  />
                )}
                {schedules
                  .filter((schedule) => schedule.phase === phase)
                  .map((schedule) => {
                    const target = targetText(schedule, values.groups);
                    const stage =
                      schedule.phase === 'SELECTION' && schedule.stage
                        ? stages[schedule.stage.index]?.name
                        : undefined;
                    const title = [target, schedule.title]
                      .filter(Boolean)
                      .join(' · ');
                    const subtitle = [stage, whenText(schedule)]
                      .filter(Boolean)
                      .join(' · ');
                    // 글자 날짜만 있는 일정은 날짜 칸이 없어 이 화면에서 고치지 않는다(받은 그대로 보낸다)
                    return schedule.date ? (
                      <ListRow
                        key={schedule.key}
                        title={title}
                        subtitle={subtitle}
                        trailing={
                          <Icon name="chevronRight" className="size-4" />
                        }
                        onClick={() => form.editSchedule(schedule)}
                      />
                    ) : (
                      <ListRow
                        key={schedule.key}
                        title={title}
                        subtitle={subtitle}
                      />
                    );
                  })}
                <ListRow
                  add
                  icon="addCircle"
                  title={`${PHASE_NAMES[phase]} 추가`}
                  onClick={() => form.addSchedule(phase)}
                />
              </ItemGroup>
            ))}
          </div>
        </FieldSet>

        <ItemGroup>
          <ListRow
            icon="clock"
            title="활동 기간"
            trailing={
              <Text as="span" variant="body" tone="muted">
                {periodText(values.schedules) || '활동 일정으로 정해져요'}
              </Text>
            }
          />
        </ItemGroup>

        <FieldGroup>
          <Field>
            <FieldLabel htmlFor={`${id}-place`}>장소</FieldLabel>
            <Input
              id={`${id}-place`}
              value={values.place}
              onChange={(event) => set('place', event.target.value)}
              maxLength={30}
              placeholder="선택"
              autoComplete="off"
            />
          </Field>
        </FieldGroup>

        <FieldSet className="min-w-0">
          <FieldLegend>구분</FieldLegend>
          <FieldDescription>
            캠퍼스 · 과정 · 반처럼 활동이 갈리는 기준이에요. 트랙 정원과 다른
            트랙 일정 가리기는 ⋯ › 트랙 정원 · 가리기에서 바꿔요
          </FieldDescription>
          <ItemGroup>
            {values.groups.map((group) => (
              <ListRow
                key={group.key}
                title={group.name.trim() || '이름 없는 구분'}
                subtitle={[
                  MODE_NAMES[group.mode],
                  group.tracks
                    .map((track) => track.name.trim())
                    .filter(Boolean)
                    .join(', '),
                ]
                  .filter(Boolean)
                  .join(' · ')}
                trailing={<Icon name="chevronRight" className="size-4" />}
                onClick={() => form.editGroup(group)}
              />
            ))}
            {values.groups.length < GROUP_MAX && (
              <ListRow
                add
                icon="addCircle"
                title="구분 추가"
                onClick={form.addGroup}
              />
            )}
          </ItemGroup>
        </FieldSet>

        <FieldSet className="min-w-0">
          <FieldLegend>소개</FieldLegend>
          {programLink}
          <FieldGroup>
            {LISTS.map(([key, label, hint]) => (
              <Field key={key}>
                <FieldLabel htmlFor={`${id}-${key}`}>{label}</FieldLabel>
                <Textarea
                  id={`${id}-${key}`}
                  value={values[key]}
                  onChange={(event) => set(key, event.target.value)}
                  placeholder={hint}
                  rows={2}
                  className="min-h-0"
                />
              </Field>
            ))}
            <Field>
              <FieldLabel htmlFor={`${id}-fee`}>참여비</FieldLabel>
              <Input
                id={`${id}-fee`}
                value={values.fee}
                onChange={(event) => set('fee', event.target.value)}
                maxLength={50}
                placeholder="무료, 30만 원"
                autoComplete="off"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${id}-official`}>공식 안내</FieldLabel>
              <Input
                id={`${id}-official`}
                inputMode="url"
                value={values.officialUrl}
                onChange={(event) => set('officialUrl', event.target.value)}
                maxLength={500}
                placeholder="선택"
                autoComplete="off"
              />
            </Field>
          </FieldGroup>
        </FieldSet>

        <FieldSet className="min-w-0">
          <FieldLegend>참여</FieldLegend>
          <FieldGroup>
            <Field orientation="horizontal">
              <FieldLabel htmlFor={`${id}-join`}>참여 방식</FieldLabel>
              <NativeSelect
                id={`${id}-join`}
                value={values.joinMode}
                onChange={(event) =>
                  set('joinMode', event.target.value as JoinMode)
                }
              >
                {Object.entries(JOIN_MODES).map(([mode, label]) => (
                  <option key={mode} value={mode}>
                    {label}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            {inApp ? (
              <>
                <CountField
                  id={`${id}-capacity`}
                  label="정원"
                  value={values.capacity}
                  onChange={(value) => set('capacity', value)}
                />
                <CountField
                  id={`${id}-min`}
                  label="최소 인원"
                  value={values.minParticipants}
                  onChange={(value) => set('minParticipants', value)}
                />
              </>
            ) : (
              <Field>
                <FieldLabel htmlFor={`${id}-apply`}>신청 링크</FieldLabel>
                <Input
                  id={`${id}-apply`}
                  inputMode="url"
                  value={values.applyUrl}
                  onChange={(event) => set('applyUrl', event.target.value)}
                  maxLength={500}
                  placeholder="선택"
                  autoComplete="off"
                />
              </Field>
            )}
          </FieldGroup>
        </FieldSet>

        {(form.error || (values.name.trim() && form.problem)) && (
          <Text variant="caption" tone="destructive" role="alert">
            {form.error ?? form.problem}
          </Text>
        )}
      </form>
      {/* 시트의 폼 제출이 React 트리를 따라 이 폼까지 올라오지 않게 폼 밖에 둔다 */}
      <RecruitmentSheet
        open={form.recruiting}
        from={values.recruitFrom}
        to={values.recruitTo}
        onOpenChange={form.setRecruiting}
        onSave={form.saveRecruitment}
      />
      <ScheduleSheet
        editing={form.editing}
        onOpenChange={(open) => !open && form.closeSchedule()}
        onSave={form.saveSchedule}
        onRemove={form.removeSchedule}
        context={{ groups: values.groups, stages }}
      />
      <GroupSheet
        editing={form.grouping}
        others={values.groups}
        onOpenChange={(open) => !open && form.closeGroup()}
        onSave={form.saveGroup}
        onRemove={form.removeGroup}
      />
    </>
  );
}
