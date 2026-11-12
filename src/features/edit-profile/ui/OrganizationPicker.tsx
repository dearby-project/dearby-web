'use client';

import { useState } from 'react';
import {
  Avatar,
  Button,
  Command,
  CommandInput,
  CommandItem,
  CommandList,
  Icon,
  Text,
} from '@dearby/design-system';
import type { OrganizationSearchItem } from '@/entities/organization';
import { organizationLogoOf } from '@/entities/program';
import { LoadError } from '@/shared/ui';
import { ORGANIZATION_NAME_MAX } from '../model/use-organization-picker';

/** "새로 더하기" 줄의 Command 값(조직 id와 겹치지 않는다) */
const ADD = 'add-organization';

/**
 * 조직 고르기(현직업 시트): 위 검색창, 아래 결과 목록(로고 · 이름 · 부제 상위 조직 사슬). 같은 이름의 학과를 가르려고 부제를 늘 붙인다.
 * 결과는 서버가 이름 순으로 주고 Command가 다시 거르지 않는다. 검색어가 비면 목록 없이 검색창만 보인다.
 * "새로 더하기"(목록에 없는 조직을 이름으로 더함)는 결과 맨 위 한 줄이고 보일 때만 그린다(조건은 model/use-organization-picker).
 * Enter가 고르는 줄(강조)은 첫 결과다: 맨 위에 새로 더하기가 있어도 처음부터 그 줄을 강조하면 Enter 한 번에 이름만 같은 새 조직이 생긴다.
 * 결과가 없을 때만 새로 더하기가 강조된다
 */
export function OrganizationPicker({
  query,
  onQueryChange,
  name,
  items,
  searching,
  failed,
  onRetry,
  canAdd,
  hasNext,
  loadingMore,
  onLoadMore,
  onPick,
  onAdd,
}: {
  query: string;
  onQueryChange: (query: string) => void;
  /** 정리한 검색어(앞뒤 공백 없음). 새로 더할 이름이다 */
  name: string;
  items: OrganizationSearchItem[];
  searching: boolean;
  failed: boolean;
  onRetry: () => void;
  canAdd: boolean;
  hasNext: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  onPick: (organization: OrganizationSearchItem) => void;
  onAdd: (name: string) => void;
}) {
  const [active, setActive] = useState('');
  // 사용자가 화살표로 옮긴 줄이 지금 목록에 있으면 그대로, 아니면 첫 결과(없으면 새로 더하기)
  const valid =
    (canAdd && active === ADD) || items.some((item) => item.id === active);
  const highlighted = valid ? active : (items[0]?.id ?? (canAdd ? ADD : ''));
  return (
    <Command
      shouldFilter={false}
      label="조직 검색"
      value={highlighted}
      onValueChange={setActive}
      className="max-h-[min(60dvh,28rem)]"
    >
      <CommandInput
        value={query}
        onValueChange={onQueryChange}
        placeholder="회사 · 학교 · 기관 이름"
        maxLength={ORGANIZATION_NAME_MAX}
        autoFocus
      />
      {failed ? (
        <LoadError message="검색하지 못했어요" onRetry={onRetry} />
      ) : (
        <CommandList>
          {canAdd && (
            <CommandItem value={ADD} onSelect={() => onAdd(name)}>
              <Icon name="addCircle" />
              <span className="min-w-0 flex-1 truncate">
                “{name}” 새로 더하기
              </span>
            </CommandItem>
          )}
          {items.map((item) => (
            <CommandItem
              key={item.id}
              value={item.id}
              onSelect={() => onPick(item)}
            >
              <Avatar
                size="mark"
                src={organizationLogoOf(item)}
                fallback={item.initial}
              />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate">{item.name}</span>
                {item.ancestorNames.length > 0 && (
                  <Text
                    as="span"
                    variant="caption"
                    tone="muted"
                    className="truncate"
                  >
                    {item.ancestorNames.join(' › ')}
                  </Text>
                )}
              </span>
            </CommandItem>
          ))}
          {searching && (
            <Text
              variant="body"
              tone="muted"
              role="status"
              className="px-4 py-3"
            >
              찾는 중
            </Text>
          )}
          {hasNext && (
            <Button
              type="button"
              variant="plain"
              size="sm"
              className="mx-auto my-2"
              disabled={loadingMore}
              onClick={onLoadMore}
            >
              더 보기
            </Button>
          )}
        </CommandList>
      )}
    </Command>
  );
}
