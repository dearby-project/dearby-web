'use client';

import { useState } from 'react';
import {
  Button,
  DatePicker,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  Sheet,
  Switch,
  Text,
  TimePicker,
} from '@dearby/design-system';
import { AdaptiveSheetContent, NativeSelect } from '@/shared/ui';
import {
  PHASE_NAMES,
  scheduleProblem,
  type Phase,
  type ScheduleValue,
} from '../lib/schedule';
import { dateOf, textOf } from '../lib/date-text';

/**
 * 일정 입력 · 고치기 시트(시안 ㉙-c3 · ㉙-c5): 이름 · 종류(선발 과정 · 활동 일정) · 하루 종일 · 시작 · 끝(선택) → 저장, 고칠 때는 아래 일정 삭제.
 * 반복 · 건너뛸 날(㉙-c6~c8)과 장소는 서버에 없다(서버 #118). 열 때마다 받은 값에서 시작한다
 */
export function ScheduleSheet({
  editing,
  onOpenChange,
  onSave,
  onRemove,
}: {
  editing: { value: ScheduleValue; isNew: boolean } | null;
  onOpenChange: (open: boolean) => void;
  onSave: (value: ScheduleValue) => void;
  onRemove: (key: string) => void;
}) {
  return (
    <Sheet open={editing !== null} onOpenChange={onOpenChange}>
      <AdaptiveSheetContent title={editing?.isNew ? '일정 추가' : '일정'}>
        {editing && (
          <ScheduleForm
            key={editing.value.key}
            initial={editing.value}
            isNew={editing.isNew}
            onSave={onSave}
            onRemove={onRemove}
          />
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}

function ScheduleForm({
  initial,
  isNew,
  onSave,
  onRemove,
}: {
  initial: ScheduleValue;
  isNew: boolean;
  onSave: (value: ScheduleValue) => void;
  onRemove: (key: string) => void;
}) {
  const [value, setValue] = useState(initial);
  const [tried, setTried] = useState(false);
  const set = (patch: Partial<ScheduleValue>) =>
    setValue((current) => ({ ...current, ...patch }));
  const problem = scheduleProblem(value);
  return (
    <form
      className="flex flex-col gap-4 pb-1 pt-2"
      onSubmit={(event) => {
        event.preventDefault();
        setTried(true);
        if (!problem) onSave(value);
      }}
    >
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="schedule-title">이름</FieldLabel>
          <Input
            id="schedule-title"
            value={value.title}
            onChange={(event) => set({ title: event.target.value })}
            maxLength={100}
            autoComplete="off"
          />
        </Field>
        <Field orientation="horizontal">
          <FieldLabel htmlFor="schedule-phase">종류</FieldLabel>
          <NativeSelect
            id="schedule-phase"
            value={value.phase}
            onChange={(event) => set({ phase: event.target.value as Phase })}
          >
            {Object.entries(PHASE_NAMES).map(([phase, name]) => (
              <option key={phase} value={phase}>
                {name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </FieldGroup>

      <FieldGroup>
        <Field orientation="horizontal">
          <FieldLabel htmlFor="schedule-all-day">하루 종일</FieldLabel>
          <Switch
            id="schedule-all-day"
            checked={value.allDay}
            onCheckedChange={(allDay) =>
              set(allDay ? { allDay, time: '', endTime: '' } : { allDay })
            }
          />
        </Field>
        <MomentRow
          label="시작"
          date={value.date}
          time={value.allDay ? undefined : value.time}
          onChange={(date, time) => set({ date, time })}
        />
        <MomentRow
          label="끝"
          date={value.endDate}
          time={value.allDay ? undefined : value.endTime}
          clearable
          onChange={(endDate, endTime) => set({ endDate, endTime })}
        />
      </FieldGroup>

      {tried && problem && (
        <Text variant="caption" tone="destructive" role="alert">
          {problem}
        </Text>
      )}
      <Button type="submit" size="lg" block>
        저장
      </Button>
      {!isNew && (
        <Button
          type="button"
          variant="plain"
          className="text-destructive"
          onClick={() => onRemove(initial.key)}
        >
          일정 삭제
        </Button>
      )}
    </form>
  );
}

/** 날짜(와 시각) 한 줄. 끝은 비울 수 있다 */
function MomentRow({
  label,
  date,
  time,
  clearable,
  onChange,
}: {
  label: string;
  date: string;
  /** undefined면 하루 종일이라 시각 칸이 없다 */
  time?: string;
  clearable?: boolean;
  onChange: (date: string, time: string) => void;
}) {
  return (
    <Field orientation="horizontal">
      <FieldLabel>{label}</FieldLabel>
      {/* 시각 칸은 Enter로 확정한다. 그 Enter가 시트를 저장하지 않게 입력 칸의 Enter만 막는다 */}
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
          onChange={(picked) => onChange(textOf(picked), time ?? '')}
        />
        {time !== undefined && date && (
          <TimePicker
            label={`${label} 시각`}
            placeholder="시각"
            value={time || undefined}
            onChange={(picked) => onChange(date, picked)}
          />
        )}
        {clearable && date && (
          <Button
            type="button"
            variant="plain"
            size="icon-sm"
            icon="close"
            aria-label={`${label} 비우기`}
            onClick={() => onChange('', '')}
          />
        )}
      </div>
    </Field>
  );
}
