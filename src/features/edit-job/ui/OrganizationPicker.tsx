'use client';

import {
  Avatar,
  Badge,
  Button,
  Icon,
  RadioGroup,
  RadioGroupItem,
  Text,
} from '@dearby/design-system';
import type { OrganizationSearchItem } from '@/entities/organization';
import { organizationLogoOf } from '@/entities/program';
import { LoadError } from '@/shared/ui';
import { ORGANIZATION_NAME_MAX } from '../model/use-organization-picker';
import { ChoiceRow, GROUPED } from './ChoiceRow';
import { PickerSearch } from './PickerSearch';

/** "이름으로 넣기" 줄의 라디오 값(조직 id와 겹치지 않는다) */
const NAME_VALUE = 'name';

/**
 * 조직 고르기 목록(시안 웹 조직 대화상자): 위 검색 칸, 아래 결과 묶음(로고 · 이름 · "그룹" · 보조 줄 `상위 조직 › … · 지역`, 오른쪽 라디오),
 * 그 아래 따로 묶은 `'검색어' 이름으로 넣기` 줄(목록에 없는 조직을 이름으로 더함, 보일 조건은 model/use-organization-picker).
 * 고르면 선택만 바뀌고 확정은 쓰는 쪽 "고르기" 버튼이 한다. 검색어가 비면 목록 없이 검색 칸만 보인다.
 * 결과를 새로 받는 동안(stale)은 앞 검색어의 결과라 흐리게 하고, 다음 쪽 실패는 받은 목록을 지우지 않고 "더 보기" 자리에만 알린다
 */
export function OrganizationPicker({
  query,
  onQueryChange,
  name,
  items,
  stale,
  failed,
  onRetry,
  canAdd,
  hasNext,
  loadingMore,
  moreFailed,
  onLoadMore,
  selected,
  onSelect,
}: {
  query: string;
  onQueryChange: (query: string) => void;
  /** 정리한 검색어(앞뒤 공백 없음). 새로 더할 이름이다 */
  name: string;
  items: OrganizationSearchItem[];
  stale: boolean;
  failed: boolean;
  onRetry: () => void;
  canAdd: boolean;
  hasNext: boolean;
  loadingMore: boolean;
  moreFailed: boolean;
  onLoadMore: () => void;
  /** 고른 조직: 목록에서 고른 것은 id, 이름으로 넣는 것은 id 없이 이름 */
  selected: { id: string | null; name: string } | null;
  onSelect: (organization: {
    id: string | null;
    name: string;
    path: string[];
  }) => void;
}) {
  const value = selected ? (selected.id ?? NAME_VALUE) : '';
  return (
    <div className="flex min-h-0 flex-col gap-4">
      <PickerSearch
        label="조직 검색"
        placeholder="조직 검색"
        value={query}
        onChange={onQueryChange}
        maxLength={ORGANIZATION_NAME_MAX}
      />
      <div className="-mx-1 max-h-[min(50dvh,24rem)] overflow-y-auto px-1">
        {failed ? (
          <LoadError message="검색하지 못했어요" onRetry={onRetry} />
        ) : (
          <RadioGroup
            aria-label="조직"
            aria-busy={stale}
            value={value}
            onValueChange={(next) => {
              if (next === NAME_VALUE) onSelect({ id: null, name, path: [] });
              else {
                const item = items.find((candidate) => candidate.id === next);
                if (item)
                  onSelect({
                    id: item.id,
                    name: item.name,
                    path: item.ancestorNames,
                  });
              }
            }}
            className={`gap-4 ${stale ? 'opacity-60' : ''}`}
          >
            {items.length > 0 && (
              <div className={GROUPED}>
                {items.map((item) => (
                  <ChoiceRow
                    key={item.id}
                    media={
                      <Avatar
                        size="mark"
                        src={organizationLogoOf(item)}
                        fallback={item.initial}
                      />
                    }
                    title={item.name}
                    badge={
                      item.isBusinessGroup ? (
                        <Badge variant="outline" size="sm">
                          그룹
                        </Badge>
                      ) : undefined
                    }
                    subtitle={
                      [item.ancestorNames.join(' › '), item.region]
                        .filter(Boolean)
                        .join(' · ') || undefined
                    }
                    control={<RadioGroupItem value={item.id} />}
                  />
                ))}
              </div>
            )}
            {canAdd && (
              <div className={GROUPED}>
                <ChoiceRow
                  media={<Icon name="addCircle" className="size-5" />}
                  title={`'${name}' 이름으로 넣기`}
                  tone="accent"
                  control={<RadioGroupItem value={NAME_VALUE} />}
                />
              </div>
            )}
          </RadioGroup>
        )}
        {!failed && (hasNext || moreFailed) && (
          <div className="flex flex-col items-center gap-1 py-2">
            {moreFailed && (
              <Text variant="caption" tone="destructive" role="alert">
                더 불러오지 못했어요
              </Text>
            )}
            <Button
              type="button"
              variant="plain"
              size="sm"
              disabled={loadingMore}
              onClick={onLoadMore}
            >
              {moreFailed ? '다시 시도' : '더 보기'}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
