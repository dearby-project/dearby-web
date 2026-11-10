'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import {
  Checkbox,
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
  Text,
} from '@dearby/design-system';

/**
 * 가져온 목록에서 여러 개 고르기: 머리(몇 개까지 넣을 수 있는지) · 스크롤되는 묶음 목록.
 * 목록으로 바뀌면 누른 가져오기 버튼이 사라지므로 초점을 머리로 옮긴다(화면 읽기가 머리부터 읽는다)
 */
export function PickList({
  heading,
  children,
}: {
  heading: string;
  children: ReactNode;
}) {
  const head = useRef<HTMLDivElement>(null);
  useEffect(() => head.current?.focus(), []);
  return (
    <div className="flex min-h-0 flex-col gap-1.5">
      <div ref={head} tabIndex={-1} className="px-1 outline-none">
        <Text variant="caption" tone="muted">
          {heading}
        </Text>
      </div>
      <div className="max-h-[45dvh] overflow-y-auto rounded-md">
        <ItemGroup>{children}</ItemGroup>
      </div>
    </div>
  );
}

/**
 * 고르는 줄: 체크박스 · 제목 · 보조 줄. 줄 어디를 눌러도 고르고(label), 고른 상태는 체크박스(role=checkbox)로 읽힌다.
 * added면 이미 폼에 넣은 것이라 고른 채로 막는다. full이면 더 넣을 수 없어 고르지 않은 줄을 막는다.
 * children은 고른 줄 아래에 붙는 입력(앱 이름 · 내 역할)
 */
export function PickRow({
  title,
  mark,
  description,
  checked,
  added,
  full,
  onCheckedChange,
  children,
}: {
  title: string;
  /** 제목 옆 표시(비공개 자물쇠) */
  mark?: ReactNode;
  description?: string;
  checked: boolean;
  added: boolean;
  full: boolean;
  onCheckedChange: (checked: boolean) => void;
  children?: ReactNode;
}) {
  const disabled = added || (full && !checked);
  return (
    <Item className="flex-wrap gap-y-2">
      <label
        className={
          disabled
            ? 'flex min-w-0 flex-1 items-center gap-3 py-1'
            : 'flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-1'
        }
      >
        <Checkbox
          checked={added || checked}
          disabled={disabled}
          onCheckedChange={(next) => onCheckedChange(next === true)}
        />
        <ItemContent>
          <ItemTitle>
            {title}
            {mark}
          </ItemTitle>
          {(added || description) && (
            <ItemDescription>
              {added ? '이미 넣었어요' : description}
            </ItemDescription>
          )}
        </ItemContent>
      </label>
      {checked && !added && children && (
        <div className="basis-full pb-1 pl-[34px]">{children}</div>
      )}
    </Item>
  );
}
