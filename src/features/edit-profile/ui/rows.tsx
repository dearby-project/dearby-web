'use client';

import type { ReactNode } from 'react';
import {
  Button,
  Field,
  FieldContent,
  Icon,
  ListRow,
  LockToggle,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Switch,
  Text,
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
 * 공개 스위치(프로필 수정 기본 묶음의 직업 · 소개): 켠 항목은 교환 전 프로필(비로그인 포함)에 보인다. 이름은 "직업 공개"처럼 aria-label로 준다.
 * 보이는 "공개"는 묶음 제목 줄 오른쪽에 한 번이다(publicHead, #58, 스위치는 줄 맨 오른쪽에 두어 열을 맞춘다)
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
 * 시트의 공개 줄(#61 사용자 결정 "토글이 뭐하는 토글인지 라벨이 필요해"): 글자 | ⓘ 안내 | 자물쇠 토글(디자인 시스템 LockToggle,
 * 열림 = 공개, 잠김 = 비공개, 줄의 비공개 자물쇠와 같은 뜻, #69). ⓘ는 누르면(터치 포함) 디자인 시스템 Popover로 뜻을 알린다.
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
      // 글자를 상태에 따라 바꿀지 사용자에게 물어 둔 상태다(#69). 바꾸게 되면 이 한 곳만 고친다
      title="공개"
      trailing={
        <>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="plain"
                size="icon-sm"
                icon="info"
                aria-label="공개 여부 안내"
              />
            </PopoverTrigger>
            <PopoverContent className="w-64">
              <Text variant="body">
                자물쇠로 잠근 항목은 명함을 주지 않은 사람에게는 보이지 않아요
              </Text>
            </PopoverContent>
          </Popover>
          <LockToggle
            checked={checked}
            onCheckedChange={onChange}
            aria-label={`${label} 공개`}
          />
        </>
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
