'use client';

import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  type ReactNode,
} from 'react';
import {
  Checkbox,
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
  Text,
} from '@dearby/design-system';
import { StatusText } from '@/shared/ui';

/** 상한 안내의 id. 상한에 걸려 막힌 줄의 체크박스가 설명으로 가리킨다 */
const LimitNote = createContext<string | undefined>(undefined);

/**
 * 가져온 목록에서 여러 개 고르기: 머리(몇 개까지 넣을 수 있는지) · 스크롤되는 묶음 목록.
 * 목록으로 바뀌면 누른 가져오기 버튼이 사라지므로 초점을 머리로 옮긴다(화면 읽기가 머리부터 읽는다).
 * 남은 자리(remaining)를 다 고르면(full) 나머지 줄이 막히는 까닭을 머리 아래에 알리고, 막힌 줄의 체크박스가 그 글을 설명으로 가리킨다
 */
export function PickList({
  heading,
  remaining,
  full,
  children,
}: {
  heading: string;
  remaining: number;
  full: boolean;
  children: ReactNode;
}) {
  const head = useRef<HTMLDivElement>(null);
  useEffect(() => head.current?.focus(), []);
  const note = useId();
  return (
    <div className="flex min-h-0 flex-col gap-1.5">
      <div ref={head} tabIndex={-1} className="px-1 outline-none">
        <Text variant="caption" tone="muted">
          {heading}
        </Text>
      </div>
      <div id={note} className={full ? 'flex flex-col' : 'contents'}>
        <StatusText>
          {full
            ? `${remaining}개까지 넣을 수 있어요. 다른 것을 고르려면 고른 것을 빼 주세요`
            : null}
        </StatusText>
      </div>
      <div className="max-h-[45dvh] overflow-y-auto rounded-md">
        <LimitNote value={full ? note : undefined}>
          <ItemGroup>{children}</ItemGroup>
        </LimitNote>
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
  const limitNote = useContext(LimitNote);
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
          aria-describedby={!added && disabled ? limitNote : undefined}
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
