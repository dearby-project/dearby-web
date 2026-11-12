'use client';

import { useState } from 'react';
import {
  Button,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  Sheet,
  Switch,
  Text,
} from '@dearby/design-system';
import { AdaptiveSheetContent, NativeSelect } from '@/shared/ui';
import {
  PHASE_NAMES,
  scheduleProblem,
  type Phase,
  type ScheduleValue,
} from '../lib/schedule';
import { DateRow } from './DateRow';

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
        <DateRow
          label="시작"
          date={value.date}
          time={value.allDay ? undefined : value.time}
          onChange={(date, time) => set({ date, time })}
        />
        <DateRow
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
