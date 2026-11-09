'use client';

import type { ComponentProps, ReactNode } from 'react';
import {
  Field,
  FieldContent,
  FieldLabel,
  Input,
  Skeleton,
  Switch,
  Text,
  TextSkeleton,
} from '@dearby/design-system';

/** 입력 한 칸의 값과 공개 여부 */
export type Entry = { value: string; public: boolean };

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

/** 입력 한 칸 줄(소셜 링크·연락처): 이름, 주소 앞부분(있으면)과 입력 칸, 공개 스위치 */
export function EntryRow({
  id,
  label,
  prefix,
  entry,
  onChange,
  ...input
}: {
  id: string;
  label: string;
  prefix?: string;
  entry: Entry;
  onChange: (entry: Entry) => void;
} & Omit<ComponentProps<typeof Input>, 'id' | 'value' | 'onChange'>) {
  return (
    <Row
      end={
        <PublicSwitch
          label={label}
          checked={entry.public}
          onChange={(checked) => onChange({ ...entry, public: checked })}
        />
      }
    >
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="flex min-w-0 items-baseline">
        {prefix && (
          <Text variant="bodyLarge" tone="muted" className="shrink-0">
            {prefix}
          </Text>
        )}
        <Input
          id={id}
          value={entry.value}
          onChange={(event) =>
            onChange({ ...entry, value: event.target.value })
          }
          {...input}
        />
      </div>
    </Row>
  );
}

/** 불러오는 동안의 묶음 안 한 줄(Row와 같은 칸): 이름·값 두 줄과 공개 스위치 자리(이름 줄처럼 스위치가 없으면 toggle={false}) */
export function RowSkeleton({ toggle = true }: { toggle?: boolean }) {
  return (
    <Field className="flex-row items-center gap-3">
      <FieldContent className="min-w-0 gap-0.5">
        <TextSkeleton variant="caption" className="w-12" />
        <TextSkeleton variant="bodyLarge" className="w-40" />
      </FieldContent>
      {toggle && (
        <Skeleton className="h-[31px] w-[51px] shrink-0 rounded-full" />
      )}
    </Field>
  );
}
