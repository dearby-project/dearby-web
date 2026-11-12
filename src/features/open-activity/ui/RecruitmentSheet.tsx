'use client';

import { useState } from 'react';
import { Button, FieldGroup, Sheet, Text } from '@dearby/design-system';
import { AdaptiveSheetContent } from '@/shared/ui';
import type { MomentValue } from '../lib/activity-body';
import { recruitProblem } from '../lib/schedule';
import { DateRow } from './DateRow';

/**
 * 모집 시트(#196): 선발 과정 맨 위 "모집" 줄을 누르면 시작 · 마감(날짜와 시각, 둘 다 비울 수 있다) → 저장.
 * 값은 일정이 아니라 활동의 모집 기간(recruitment)이다. 열 때마다 폼의 값에서 시작한다
 */
export function RecruitmentSheet({
  open,
  from,
  to,
  onOpenChange,
  onSave,
}: {
  open: boolean;
  from: MomentValue;
  to: MomentValue;
  onOpenChange: (open: boolean) => void;
  onSave: (from: MomentValue, to: MomentValue) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <AdaptiveSheetContent title="모집">
        {open && (
          <RecruitmentForm initialFrom={from} initialTo={to} onSave={onSave} />
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}

function RecruitmentForm({
  initialFrom,
  initialTo,
  onSave,
}: {
  initialFrom: MomentValue;
  initialTo: MomentValue;
  onSave: (from: MomentValue, to: MomentValue) => void;
}) {
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const problem = recruitProblem(from, to);
  return (
    <form
      className="flex flex-col gap-4 pb-1 pt-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!problem) onSave(from, to);
      }}
    >
      <FieldGroup>
        <DateRow
          label="시작"
          clearable
          date={from.date}
          time={from.time}
          onChange={(date, time) => setFrom({ date, time })}
        />
        <DateRow
          label="마감"
          clearable
          date={to.date}
          time={to.time}
          onChange={(date, time) => setTo({ date, time })}
        />
      </FieldGroup>
      {problem && (
        <Text variant="caption" tone="destructive" role="alert">
          {problem}
        </Text>
      )}
      <Button type="submit" size="lg" block disabled={Boolean(problem)}>
        저장
      </Button>
    </form>
  );
}
