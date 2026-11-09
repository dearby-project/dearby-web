'use client';

import type { ReactNode } from 'react';
import {
  Field,
  FieldContent,
  Icon,
  ListRow,
  Switch,
} from '@dearby/design-system';

/** 묶음 제목 줄(FieldLegend) 오른쪽, 스위치 열(51) 바로 위의 "공개" 한 번(#58). 스위치마다 "이메일 공개" 같은 이름이 있어 화면 읽기에서는 뺀다 */
export const publicHead = () => (
  <span aria-hidden className="w-[51px] text-center">
    공개
  </span>
);

/** 소셜 링크 · 링크 줄의 비공개 표시(공개 여부는 시트 안에서 바꾼다, #61 사용자 결정). 공개인 줄에는 아무것도 없다 */
export const PrivateMark = () => <Icon name="lock" size={16} label="비공개" />;

/**
 * 공개 스위치: 켠 항목은 교환 전 프로필(비로그인 포함)에 보인다. 이름은 "이메일 공개"처럼 aria-label로 준다.
 * 보이는 "공개"는 프로필 수정 묶음에서는 제목 줄 오른쪽에 한 번(publicHead, #58, 스위치는 줄 맨 오른쪽에 두어 열을 맞춘다),
 * 시트에서는 PublicRow의 줄 제목이다
 */
export function PublicSwitch({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <Switch
      checked={checked}
      onCheckedChange={onChange}
      aria-label={`${label} 공개`}
    />
  );
}

/**
 * 시트의 "공개 | 스위치" 줄(#61 사용자 결정 "토글이 뭐하는 토글인지 라벨이 필요해"). 입력 칸 옆이 아니라 따로 한 줄이고,
 * 디자인 시스템 ListRow라 ItemGroup 안에 둔다(DateTimeField의 "하루 종일" 줄과 같은 모양)
 */
export function PublicRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <ListRow
      title="공개"
      trailing={
        <PublicSwitch label={label} checked={checked} onChange={onChange} />
      }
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
