'use client';

import { useState } from 'react';
import {
  Avatar,
  Icon,
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  ItemGroup,
  ListRow,
  Text,
} from '@dearby/design-system';
import {
  useOrganizationSearch,
  type OrganizationSearchItem,
} from '@/entities/organization';
import { organizationLogoOf } from '@/entities/program';
import { useDebounced } from '@/shared/lib';
import { LoadError } from '@/shared/ui';

/**
 * 조직 찾기(GET /v1/organizations?q=): 검색 칸과 결과 줄(로고 · 이름 · "상위 › …" · 도메인). 줄을 누르면 고른다.
 * 첫 쪽만 보인다(이름을 더 적어 좁힌다)
 */
export function OrganizationSearch({
  label,
  onPick,
}: {
  label: string;
  onPick: (organization: OrganizationSearchItem) => void;
}) {
  const [query, setQuery] = useState('');
  const q = useDebounced(query.trim(), 250);
  const search = useOrganizationSearch(q);
  const items = search.data?.pages[0]?.items ?? [];
  return (
    <div className="flex min-h-0 flex-col gap-3">
      <InputGroup variant="filled">
        <InputGroupAddon>
          <Icon name="search" />
        </InputGroupAddon>
        <InputGroupInput
          type="text"
          inputMode="search"
          enterKeyHint="search"
          aria-label={label}
          placeholder={label}
          value={query}
          maxLength={100}
          autoComplete="off"
          autoFocus
          onChange={(event) => setQuery(event.target.value)}
        />
      </InputGroup>
      <div className="-mx-1 max-h-[min(50dvh,24rem)] overflow-y-auto px-1">
        {search.isError ? (
          <LoadError
            message="검색하지 못했어요"
            onRetry={() => void search.refetch()}
          />
        ) : q && !search.isPending && items.length === 0 ? (
          <Text as="p" variant="caption" tone="muted" className="py-4">
            찾는 조직이 없어요
          </Text>
        ) : (
          items.length > 0 && (
            <ItemGroup>
              {items.map((item) => (
                <ListRow
                  key={item.id}
                  media={
                    <Avatar
                      size="mark"
                      src={organizationLogoOf(item)}
                      fallback={item.initial}
                    />
                  }
                  title={item.name}
                  subtitle={
                    [item.ancestorNames.join(' › '), item.homepageDomain]
                      .filter(Boolean)
                      .join(' · ') || undefined
                  }
                  onClick={() => onPick(item)}
                />
              ))}
            </ItemGroup>
          )
        )}
      </div>
    </div>
  );
}
