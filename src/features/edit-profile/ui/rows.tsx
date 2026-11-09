'use client';

import type { ComponentProps, ReactNode } from 'react';
import {
  cn,
  Field,
  FieldContent,
  FieldLabel,
  Input,
  Switch,
  Text,
} from '@dearby/design-system';
import { usernameFromUrl } from '@/entities/profile';
import type { Entry } from '../model/patch';

/**
 * 묶음 제목 줄(FieldLegend) 오른쪽, 스위치 열(51) 바로 위의 "공개" 한 번(#58). 스위치마다 "이메일 공개" 같은 이름이 있어 화면 읽기에서는 뺀다.
 * edit면 스위치 뒤에 연필 버튼(40 + 간격 8)이 있는 묶음(소셜 링크 · 링크, #61)이라 그만큼 왼쪽에 둔다
 */
export const publicHead = (edit?: boolean) => (
  <span aria-hidden className={cn('w-[51px] text-center', edit && 'mr-12')}>
    공개
  </span>
);

/**
 * 공개 스위치: 켠 항목은 교환 전 프로필(비로그인 포함)에 보인다. 보이는 "공개"는 묶음 제목 줄 오른쪽에 한 번만 두고(#58),
 * 스위치마다의 이름은 "이메일 공개"처럼 aria-label로 준다. 줄의 맨 오른쪽에 두어 묶음 안 스위치 열을 맞춘다
 */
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
    <Switch
      checked={checked}
      onCheckedChange={onChange}
      disabled={disabled}
      aria-label={`${label} 공개`}
    />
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

/**
 * 입력 한 칸 줄(소셜 링크·연락처): 이름, 주소 앞부분(있으면)과 입력 칸, 공개 스위치.
 * 앞부분이 있는 칸에 그 서비스의 프로필 주소를 통째로 붙여 넣으면 사용자 이름만 남긴다
 */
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
          onChange={({ target: { value } }) =>
            onChange({
              ...entry,
              value: prefix ? usernameFromUrl(value, prefix) : value,
            })
          }
          {...input}
        />
      </div>
    </Row>
  );
}
