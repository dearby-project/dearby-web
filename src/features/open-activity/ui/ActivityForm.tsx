'use client';

import {
  Button,
  DatePicker,
  Field,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  Icon,
  Input,
  ItemGroup,
  ListRow,
  Text,
  TimePicker,
} from '@dearby/design-system';
import { joinsInApp, type JoinMode } from '@/entities/activity';
import { NativeSelect } from '@/shared/ui';
import type { MomentValue } from '../lib/activity-body';
import { dateOf, textOf } from '../lib/date-text';
import {
  PHASE_NAMES,
  sortedSchedules,
  whenText,
  type Phase,
} from '../lib/schedule';
import type { ActivityForm as Form } from '../model/activity-form';
import { ScheduleSheet } from './ScheduleSheet';

const JOIN_MODES: Record<JoinMode, string> = {
  APPROVAL: '개설자 승인',
  INSTANT: '바로 참여',
  EXTERNAL: '바깥 링크로 신청',
};

/** 날짜 한 줄: 이름 · 날짜(와 시각) · 비우기. 비우기는 값이 있을 때만 */
function DateRow({
  label,
  date,
  time,
  onChange,
}: {
  label: string;
  date: string;
  time?: string;
  onChange: (value: MomentValue) => void;
}) {
  return (
    <Field orientation="horizontal">
      <FieldLabel>{label}</FieldLabel>
      {/* 시각 칸은 Enter로 확정한다. 폼 안이라 그 Enter가 폼을 제출하지 않게 입력 칸의 Enter만 막는다(버튼의 Enter는 누르기로 둔다) */}
      <div
        className="flex items-center gap-2"
        onKeyDown={(event) => {
          if (event.key === 'Enter' && event.target instanceof HTMLInputElement)
            event.preventDefault();
        }}
      >
        <DatePicker
          label={label}
          placeholder="선택"
          value={dateOf(date)}
          onChange={(picked) =>
            onChange({ date: textOf(picked), time: time ?? '' })
          }
        />
        {time !== undefined && date && (
          <TimePicker
            label={`${label} 시각`}
            placeholder="시각"
            value={time || undefined}
            onChange={(picked) => onChange({ date, time: picked })}
          />
        )}
        {date && (
          <Button
            type="button"
            variant="plain"
            size="icon-sm"
            icon="close"
            aria-label={`${label} 비우기`}
            onClick={() => onChange({ date: '', time: '' })}
          />
        )}
      </div>
    </Field>
  );
}

/**
 * 활동(회차) 만들기 폼(시안 ㉙-c · L②-e): 소속 줄 → 활동 이름 → 모집 · 활동 기간 → 장소 → 참여(참여 방식 · 정원 · 최소 인원, 바깥 링크면 신청 링크).
 * 일정은 묶음(선발 과정 · 활동 일정)마다 날짜순 행과 추가 줄, 누르면 일정 시트(#123). 참여 폼 · 참여 조건 · 대화방(디스코드)은 서버에 없어 그리지 않는다. 열기 버튼은 화면 머리에 있고 form 속성(id)으로 제출한다
 */
export function ActivityForm({
  id,
  form,
  owner,
}: {
  id: string;
  form: Form;
  /** 맨 위 소속 줄(프로그램 썸네일과 이름) */
  owner: React.ReactNode;
}) {
  const { values, set } = form;
  const inApp = joinsInApp(values);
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
          <FieldLegend>모집</FieldLegend>
          <FieldGroup>
            <DateRow
              label="시작"
              date={values.recruitFrom.date}
              time={values.recruitFrom.time}
              onChange={(value) => set('recruitFrom', value)}
            />
            <DateRow
              label="마감"
              date={values.recruitTo.date}
              time={values.recruitTo.time}
              onChange={(value) => set('recruitTo', value)}
            />
          </FieldGroup>
        </FieldSet>

        <FieldSet className="min-w-0">
          <FieldLegend>활동 기간</FieldLegend>
          <FieldGroup>
            <DateRow
              label="시작"
              date={values.periodFrom}
              onChange={({ date }) => set('periodFrom', date)}
            />
            <DateRow
              label="끝"
              date={values.periodTo}
              onChange={({ date }) => set('periodTo', date)}
            />
          </FieldGroup>
        </FieldSet>

        <FieldSet className="min-w-0">
          <FieldLegend>일정</FieldLegend>
          <div className="flex flex-col gap-3">
            {(Object.keys(PHASE_NAMES) as Phase[]).map((phase) => (
              <ItemGroup key={phase} aria-label={PHASE_NAMES[phase]}>
                {sortedSchedules(values.schedules)
                  .filter((schedule) => schedule.phase === phase)
                  .map((schedule) => (
                    <ListRow
                      key={schedule.key}
                      title={schedule.title}
                      subtitle={whenText(schedule)}
                      trailing={<Icon name="chevronRight" className="size-4" />}
                      onClick={() => form.editSchedule(schedule)}
                    />
                  ))}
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
      <ScheduleSheet
        editing={form.editing}
        onOpenChange={(open) => !open && form.closeSchedule()}
        onSave={form.saveSchedule}
        onRemove={form.removeSchedule}
      />
    </>
  );
}

/** 사람 수 칸(1~10000, 비우면 제한 없음) */
function CountField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field orientation="horizontal">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="flex items-center gap-1">
        <Input
          id={id}
          type="number"
          inputMode="numeric"
          min={1}
          max={10000}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="제한 없음"
          className="w-28 text-right [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        <Text as="span" variant="body" tone="muted">
          명
        </Text>
      </div>
    </Field>
  );
}
