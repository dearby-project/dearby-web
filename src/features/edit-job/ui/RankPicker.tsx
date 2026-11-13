'use client';

import { RadioGroup, RadioGroupItem, Text } from '@dearby/design-system';
import { LoadError } from '@/shared/ui';
import type { RankSection } from '../model/use-rank-picker';
import { ChoiceRow, GROUPED } from './ChoiceRow';
import { PickerSearch } from './PickerSearch';

/** 나무 한 단계의 들여쓰기(px) */
const INDENT = 16;

/**
 * 직급 고르기 목록(시안 웹 직급 대화상자): 위 검색 칸, 아래 묶음마다 제목 + 라디오 목록(맨 위가 쓸 직급 묶음이고 제목이 출처, 그 아래 "다른 직급" 제목과 갈래별 묶음).
 * 출처 제목과 "다른 직급"은 15px 600, 갈래 이름은 13px 옅은 글씨다.
 * 고르면 선택만 바뀌고 확정은 쓰는 쪽 "고르기" 버튼이 한다. 묶음 구성은 model/use-rank-picker.ts에 있다
 */
export function RankPicker({
  query,
  onQueryChange,
  sections,
  selectedId,
  onSelect,
  loading,
  failed,
  onRetry,
}: {
  query: string;
  onQueryChange: (query: string) => void;
  sections: RankSection[];
  selectedId: string | undefined;
  onSelect: (rank: { id: string; name: string }) => void;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
}) {
  const searching = query.trim() !== '';
  return (
    <div className="flex min-h-0 flex-col gap-4">
      <PickerSearch
        label="직급 검색"
        placeholder="직급 검색"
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
        ) : sections.length === 0 ? (
          <Text variant="body" tone="muted" className="py-4">
            맞는 직급이 없어요
          </Text>
        ) : (
          <RadioGroup
            aria-label="직급"
            value={selectedId ?? ''}
            onValueChange={(id) => {
              const row = sections
                .flatMap((section) => section.rows)
                .find((item) => item.id === id);
              if (row) onSelect({ id: row.id, name: row.name });
            }}
            className="gap-6"
          >
            {sections.map((section) => (
              <section key={section.key} className="flex flex-col gap-1.5">
                {section.lead && (
                  <Text as="h3" variant="innerTitle" className="px-4 pt-1">
                    {section.lead}
                  </Text>
                )}
                {section.own ? (
                  <Text as="h3" variant="innerTitle" className="px-4">
                    {section.heading}
                  </Text>
                ) : (
                  <Text as="h4" variant="caption" tone="muted" className="px-4">
                    {section.heading}
                  </Text>
                )}
                <div className={GROUPED}>
                  {section.rows.map((row) => (
                    <ChoiceRow
                      key={row.id}
                      title={row.name}
                      subtitle={
                        searching
                          ? row.path.join(' › ') || undefined
                          : undefined
                      }
                      indent={searching ? 0 : row.depth * INDENT}
                      control={<RadioGroupItem value={row.id} />}
                    />
                  ))}
                </div>
              </section>
            ))}
          </RadioGroup>
        )}
      </div>
    </div>
  );
}
