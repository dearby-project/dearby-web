'use client';

import {
  Checkbox,
  RadioGroup,
  RadioGroupItem,
  Text,
} from '@dearby/design-system';
import { LoadError } from '@/shared/ui';
import type { CategoryRow } from '../lib/category-tree';
import { ChoiceRow, GROUPED } from './ChoiceRow';
import { PickerSearch } from './PickerSearch';

/** 나무 한 단계의 들여쓰기(px). 검색 결과(평평한 목록)는 들여쓰지 않는다 */
const INDENT = 16;

/**
 * 직무 고르기 목록(시안 직급 고르기와 같은 모양): 위 검색 칸, 아래 묶음 목록(들여쓰기 나무, 검색어가 있으면 평평한 목록에 조상 사슬 보조 줄).
 * multiple이면 체크(희망 직무), 아니면 라디오(현직업)다. 직군(맨 위 단계)은 굵게. 고르면 이 목록은 선택만 바꾸고 확정은 쓰는 쪽 "고르기" 버튼이 한다.
 * canPick이 아닌 줄(5개를 다 채웠을 때 나머지)은 흐리게 하고 누르지 못하며, 이미 고른 줄은 늘 누를 수 있다(빼기)
 */
export function CategoryPicker({
  label,
  placeholder,
  query,
  onQueryChange,
  rows,
  searching,
  multiple = false,
  isPicked,
  canPick = () => true,
  onSelect,
  loading,
  failed,
  onRetry,
  emptyText,
}: {
  label: string;
  placeholder: string;
  query: string;
  onQueryChange: (query: string) => void;
  rows: CategoryRow[];
  searching: boolean;
  multiple?: boolean;
  isPicked: (id: string) => boolean;
  canPick?: (row: CategoryRow) => boolean;
  onSelect: (row: CategoryRow) => void;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  emptyText: string;
}) {
  const rowOf = (row: CategoryRow) => ({
    title: row.name,
    subtitle: searching ? row.path.join(' › ') : undefined,
    indent: searching ? 0 : row.depth * INDENT,
    bold: row.parent && row.depth === 0,
  });
  const picked = rows.find((row) => isPicked(row.id))?.id ?? '';
  return (
    <div className="flex min-h-0 flex-col gap-4">
      <PickerSearch
        label={label}
        placeholder={placeholder}
        value={query}
        onChange={onQueryChange}
      />
      <div className="-mx-1 max-h-[min(50dvh,24rem)] overflow-y-auto px-1">
        {failed ? (
          <LoadError message="불러오지 못했어요" onRetry={onRetry} />
        ) : loading ? (
          <Text variant="body" tone="muted" role="status" className="py-6">
            불러오는 중
          </Text>
        ) : rows.length === 0 ? (
          <Text variant="body" tone="muted" className="py-4">
            {emptyText}
          </Text>
        ) : multiple ? (
          <div role="group" aria-label={label} className={GROUPED}>
            {rows.map((row) => (
              <ChoiceRow
                key={row.id}
                {...rowOf(row)}
                control={
                  <Checkbox
                    checked={isPicked(row.id)}
                    disabled={!isPicked(row.id) && !canPick(row)}
                    onCheckedChange={() => onSelect(row)}
                  />
                }
              />
            ))}
          </div>
        ) : (
          <RadioGroup
            aria-label={label}
            value={picked}
            onValueChange={(id) => {
              const row = rows.find((item) => item.id === id);
              if (row) onSelect(row);
            }}
            className={GROUPED}
          >
            {rows.map((row) => (
              <ChoiceRow
                key={row.id}
                {...rowOf(row)}
                control={<RadioGroupItem value={row.id} />}
              />
            ))}
          </RadioGroup>
        )}
      </div>
    </div>
  );
}
