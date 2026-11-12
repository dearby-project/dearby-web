'use client';

import type { ReactNode } from 'react';
import {
  Command,
  CommandInput,
  CommandItem,
  CommandList,
  Icon,
  Text,
} from '@dearby/design-system';
import { LoadError } from '@/shared/ui';
import type { CategoryRow } from '../lib/category-tree';

/** 들여쓰기 한 단계(px)와 기본 왼쪽 여백 */
const INDENT = 16;
const BASE = 16;

/**
 * 분류 나무(직무 · 직급) 고르기 목록: 위 검색창, 아래 들여쓰기 목록(검색어가 있으면 평평한 목록에 조상 사슬 부제).
 * 맨 위 단계(직군)는 굵게, 소제목으로만 쓰는 줄(selectable false, 직급의 갈래)은 누를 수 없는 작은 글자, 고른 줄에는 체크가 붙는다. 키보드는 위 · 아래 · Enter(디자인 시스템 Command).
 * header는 목록 위 한 줄(직급의 출처 문구), extra는 목록(스크롤) 밖 아래에 늘 보이는 줄(직급의 "다른 직급 찾기")이다.
 * 목록은 서버에서 받은 나무를 이미 거른 행이라 Command가 다시 거르지 않는다(shouldFilter false).
 */
export function CategoryPicker({
  placeholder,
  query,
  onQueryChange,
  rows,
  searching,
  isPicked,
  canPick = () => true,
  onPick,
  loading,
  failed,
  onRetry,
  emptyText,
  header,
  extra,
}: {
  placeholder: string;
  query: string;
  onQueryChange: (query: string) => void;
  rows: CategoryRow[];
  searching: boolean;
  isPicked: (id: string) => boolean;
  /** 고를 수 없는 줄(5개를 다 채웠을 때 나머지)은 흐리게 하고 누르지 못한다. 이미 고른 줄은 늘 누를 수 있다(빼기) */
  canPick?: (row: CategoryRow) => boolean;
  onPick: (row: CategoryRow) => void;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  emptyText: string;
  header?: ReactNode;
  extra?: ReactNode;
}) {
  return (
    <Command
      shouldFilter={false}
      label={placeholder}
      className="max-h-[min(60dvh,28rem)]"
    >
      <CommandInput
        value={query}
        onValueChange={onQueryChange}
        placeholder={placeholder}
        autoFocus
      />
      {failed ? (
        <LoadError message="불러오지 못했어요" onRetry={onRetry} />
      ) : loading ? (
        <Text variant="body" tone="muted" role="status" className="px-1 py-6">
          불러오는 중
        </Text>
      ) : (
        <CommandList>
          {header}
          {rows.length === 0 && (
            <Text variant="body" tone="muted" className="px-1 py-4">
              {emptyText}
            </Text>
          )}
          {rows.map((row) =>
            row.selectable ? (
              <CommandItem
                key={row.id}
                value={row.id}
                disabled={!isPicked(row.id) && !canPick(row)}
                onSelect={() => onPick(row)}
                style={{
                  paddingLeft: BASE + (searching ? 0 : row.depth * INDENT),
                }}
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span
                    className={
                      row.parent && row.depth === 0
                        ? 'truncate font-semibold'
                        : 'truncate'
                    }
                  >
                    {row.name}
                  </span>
                  {searching && row.path.length > 0 && (
                    <Text
                      as="span"
                      variant="caption"
                      tone="muted"
                      className="truncate"
                    >
                      {row.path.join(' › ')}
                    </Text>
                  )}
                </span>
                {isPicked(row.id) && (
                  <Icon name="check" label="선택됨" className="size-5" />
                )}
              </CommandItem>
            ) : (
              <Text
                key={row.id}
                as="div"
                role="presentation"
                variant="caption"
                tone="muted"
                className="px-4 pb-1 pt-3"
              >
                {row.name}
              </Text>
            ),
          )}
        </CommandList>
      )}
      {extra}
    </Command>
  );
}
