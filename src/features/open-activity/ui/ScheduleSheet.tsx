'use client';

import { useState } from 'react';
import {
  Button,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  RepeatCustom,
  RepeatField,
  Sheet,
  SkipDates,
  Switch,
  Text,
} from '@dearby/design-system';
import { AdaptiveSheetContent, NativeSelect } from '@/shared/ui';
import { calendarDateOf as dateOf } from '@/entities/activity';
import {
  PHASE_NAMES,
  scheduleProblem,
  type Phase,
  type ScheduleValue,
} from '../lib/schedule';
import { DateRow } from './DateRow';

/** 시트 안의 화면: 일정 · 반복 사용자 지정(㉙-c7 · c8) · 건너뛸 날 */
type Page = 'main' | 'custom' | 'skip';

const TITLE: Record<Exclude<Page, 'main'>, string> = {
  custom: '사용자 지정',
  skip: '건너뛸 날',
};

/**
 * 일정 입력 · 고치기 시트(시안 ㉙-c3 ~ c8): 이름 · 종류(선발 과정 · 활동 일정) · 하루 종일 · 시작 · 끝(선택) ·
 * 반복(활동 일정만, 반복 종료 · 건너뛸 날) · 장소 · 온라인 링크 → 저장, 고칠 때는 아래 일정 삭제.
 * 반복의 사용자 지정과 건너뛸 날은 같은 시트 안의 다음 화면이고(디자인 시스템 스토리와 같다) 제목이 그 화면 이름으로 바뀐다.
 * 화면 머리는 시트의 것 하나라 부품의 머리 대신 아래 "완료"로 일정 화면에 돌아온다. 열 때마다 받은 값에서 시작한다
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
  const [page, setPage] = useState<Page>('main');
  const [opened, setOpened] = useState(editing?.value.key);
  if (editing?.value.key !== opened) {
    setOpened(editing?.value.key);
    if (editing) setPage('main');
  }
  return (
    <Sheet open={editing !== null} onOpenChange={onOpenChange}>
      <AdaptiveSheetContent
        title={
          page !== 'main' ? TITLE[page] : editing?.isNew ? '일정 추가' : '일정'
        }
        size="large"
      >
        {editing && (
          <ScheduleForm
            key={editing.value.key}
            initial={editing.value}
            isNew={editing.isNew}
            page={page}
            onPage={setPage}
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
  page,
  onPage,
  onSave,
  onRemove,
}: {
  initial: ScheduleValue;
  isNew: boolean;
  page: Page;
  onPage: (page: Page) => void;
  onSave: (value: ScheduleValue) => void;
  onRemove: (key: string) => void;
}) {
  const [value, setValue] = useState(initial);
  const [tried, setTried] = useState(false);
  const set = (patch: Partial<ScheduleValue>) =>
    setValue((current) => ({ ...current, ...patch }));
  const problem = scheduleProblem(value);
  const start = dateOf(value.date);
  const { repeat } = value;

  if (page === 'custom' && repeat && start)
    return (
      <div className="flex flex-col gap-4 pb-1 pt-2">
        <RepeatCustom
          value={repeat}
          start={start}
          onChange={(rule) => set({ repeat: rule })}
        >
          {/* 빈도에 맞는 칸만(부품의 기본 조립과 같다, 머리만 뺀다) */}
          <RepeatCustom.Basics />
          {repeat.frequency === 'weekly' && <RepeatCustom.Weekdays />}
          {(repeat.frequency === 'monthly' ||
            repeat.frequency === 'yearly') && <RepeatCustom.Monthly />}
        </RepeatCustom>
        <Button size="lg" block onClick={() => onPage('main')}>
          완료
        </Button>
      </div>
    );
  if (page === 'skip' && repeat && start)
    return (
      <div className="flex flex-col gap-4 pb-1 pt-2">
        <SkipDates
          value={repeat.skipDates}
          min={start}
          max={repeat.end.type === 'until' ? repeat.end.date : undefined}
          onChange={(skipDates) => set({ repeat: { ...repeat, skipDates } })}
        >
          <SkipDates.Dates />
        </SkipDates>
        <Button size="lg" block onClick={() => onPage('main')}>
          완료
        </Button>
      </div>
    );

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
            onChange={(event) => {
              const phase = event.target.value as Phase;
              // 선발 과정은 반복하지 않는다(일정 하나가 선발 단계 하나, 서버도 400)
              set(phase === 'ACTIVITY' ? { phase } : { phase, repeat: null });
            }}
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

      {/* 반복은 시작 날짜가 있는 활동 일정에만(시작 날짜가 첫 회차다) */}
      {value.phase === 'ACTIVITY' && start && (
        <RepeatField
          value={repeat}
          start={start}
          onChange={(rule) => set({ repeat: rule })}
          onCustomize={() => {
            // 사용자 지정은 지금 규칙(없으면 매주)에서 시작한다
            if (!repeat)
              set({
                repeat: {
                  frequency: 'weekly',
                  interval: 1,
                  end: { type: 'never' },
                  skipDates: [],
                },
              });
            onPage('custom');
          }}
          onEditSkipDates={() => onPage('skip')}
        />
      )}

      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="schedule-place">장소</FieldLabel>
          <Input
            id="schedule-place"
            value={value.place}
            onChange={(event) => set({ place: event.target.value })}
            maxLength={30}
            placeholder="선택"
            autoComplete="off"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="schedule-online">온라인 링크</FieldLabel>
          <Input
            id="schedule-online"
            inputMode="url"
            value={value.onlineUrl}
            onChange={(event) => set({ onlineUrl: event.target.value })}
            maxLength={500}
            placeholder="선택"
            autoComplete="off"
          />
        </Field>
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
