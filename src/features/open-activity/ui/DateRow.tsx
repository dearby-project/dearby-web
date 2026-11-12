'use client';

import {
  Button,
  DatePicker,
  Field,
  FieldLabel,
  TimePicker,
} from '@dearby/design-system';
import { calendarDateOf as dateOf, textOf } from '@/entities/activity';

/** 날짜(와 시각) 한 줄: 이름 · 날짜 · 시각(time이 undefined면 없음) · 비우기(clearable이고 값이 있을 때) */
export function DateRow({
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
