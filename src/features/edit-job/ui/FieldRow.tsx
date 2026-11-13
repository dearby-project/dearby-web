'use client';

import { Button, Icon, Text } from '@dearby/design-system';

/**
 * 현직업 대화상자의 한 줄(시안): 왼쪽 이름(조직 · 직무 · 직급), 오른쪽 고른 값 + 꺾쇠. 누르면 그 값 고르기 보기로 바뀐다.
 * 값이 있고 비울 수 있는 줄(직무 · 직급)은 꺾쇠 자리에 작은 x가 붙는다(시안에 없는 비우기, 비우지 못하면 선택 항목을 지울 길이 없다).
 * row는 고르기에서 돌아올 때 초점을 되돌릴 줄을 찾는 이름이다
 */
export function FieldRow({
  row,
  label,
  value,
  sub,
  required = false,
  onOpen,
  onClear,
}: {
  row: string;
  label: string;
  value: string | undefined;
  /** 값 아래 작은 글(조직의 위쪽 조직 사슬) */
  sub?: string;
  required?: boolean;
  onOpen: () => void;
  onClear?: () => void;
}) {
  return (
    <div className="flex min-h-11 items-center">
      <button
        type="button"
        data-row={row}
        onClick={onOpen}
        className="flex min-h-11 min-w-0 flex-1 items-center gap-3 px-4 py-2 text-left outline-none pressable focus-visible:bg-accent/60"
      >
        <span className="flex min-w-0 flex-1 flex-col">
          <Text as="span" variant="bodyLarge" truncate>
            {label}
          </Text>
          {sub && (
            <Text as="span" variant="caption" tone="muted" truncate>
              {sub}
            </Text>
          )}
        </span>
        <Text
          as="span"
          variant="body"
          tone="muted"
          truncate
          className="max-w-[70%]"
        >
          {value ?? (required ? '필수' : '선택')}
        </Text>
        {!(value && onClear) && (
          <Icon name="chevronRight" className="size-4 text-muted-foreground" />
        )}
      </button>
      {value && onClear && (
        <Button
          type="button"
          variant="plain"
          size="icon-sm"
          icon="close"
          aria-label={`${label} 비우기`}
          className="mr-1.5"
          onClick={onClear}
        />
      )}
    </div>
  );
}
