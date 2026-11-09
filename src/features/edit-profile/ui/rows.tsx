'use client';

import type { ReactNode } from 'react';
import { Field, FieldContent, Switch, Text } from '@dearby/design-system';

/** 공개 스위치: 켠 항목은 교환 전 프로필(비로그인 포함)에 보인다 */
export function PublicSwitch({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex shrink-0 items-center gap-2">
      <Text variant="caption" tone="muted">
        공개
      </Text>
      <Switch
        checked={checked}
        onCheckedChange={onChange}
        disabled={disabled}
        aria-label={`${label} 공개`}
      />
    </label>
  );
}

/** 묶음 안 한 줄: 왼쪽 입력, 오른쪽 공개 스위치 등 */
export function Row({
  children,
  end,
}: {
  children: ReactNode;
  end?: ReactNode;
}) {
  return (
    <Field className="flex-row items-center gap-3">
      <FieldContent className="min-w-0 gap-0.5">{children}</FieldContent>
      {end}
    </Field>
  );
}
