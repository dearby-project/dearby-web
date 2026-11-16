'use client';

import { useState } from 'react';
import {
  Button,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  ItemGroup,
  ListRow,
  Sheet,
  Skeleton,
  Text,
  toast,
} from '@dearby/design-system';
import {
  useActivitySearch,
  useSetRelated,
  type ActivityRecord,
  type ActivitySummary,
} from '@/entities/activity';
import { errorMessage } from '@/shared/api';
import { useDebounced } from '@/shared/lib';
import { AdaptiveSheetContent } from '@/shared/ui';
import type { ActivityHost } from '../model/activity-host';

/**
 * 관련 활동 고르기(계약 02 "관련 활동", activity.md "관련 활동"): 지금 고른 것(회차 · 시리즈 전체)과 "연결 끊기", 이름으로 활동 찾기.
 * 찾은 활동을 누르면 "이 회차만" · "{시리즈} 전체" 가운데 고른다(하나만, 다시 고르면 바꾼다). 신청 자격은 아직 "제한 없음"뿐이다
 */
export function RelatedSheet({
  activity,
  host,
}: {
  activity: ActivityRecord;
  host: ActivityHost;
}) {
  return (
    <Sheet open={host.relating} onOpenChange={host.setRelating}>
      <AdaptiveSheetContent title="관련 활동" size="large">
        {host.relating && (
          <RelatedBody
            activity={activity}
            onDone={() => host.setRelating(false)}
          />
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}

function RelatedBody({
  activity,
  onDone,
}: {
  activity: ActivityRecord;
  onDone: () => void;
}) {
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<ActivitySummary | null>(null);
  const search = useActivitySearch(useDebounced(query, 300));
  const set = useSetRelated(activity.id);
  const related = activity.related ?? null;
  const results = (search.data ?? []).filter((item) => item.id !== activity.id);
  const run = (
    target: { activityId: string } | { programId: string } | null,
    done: string,
  ) =>
    set.mutate(target, {
      onSuccess: () => {
        toast(done);
        onDone();
      },
      onError: (error) =>
        toast.error(errorMessage(error, '바꾸지 못했어요. 다시 시도해 주세요')),
    });
  return (
    <div className="flex flex-col gap-4 pb-1 pt-2">
      <Text as="p" variant="caption" tone="muted">
        이 활동과 이어지는 회차 하나나 시리즈 하나를 골라요. 고른 활동의
        페이지에도 이 활동이 보여요. 신청이나 선발에는 영향이 없어요
      </Text>
      {related && (
        <section className="flex flex-col gap-2">
          <Text as="h3" variant="rowTitle">
            지금 고른 것
          </Text>
          <ItemGroup>
            <ListRow
              title={
                related.kind === 'SERIES'
                  ? `${related.series.name} 전체`
                  : (related.activity?.name ?? related.series.name)
              }
              subtitle={
                related.kind === 'SERIES' ? '시리즈' : related.series.name
              }
            />
          </ItemGroup>
          <Button
            variant="plain"
            className="self-start text-destructive"
            disabled={set.isPending}
            onClick={() => run(null, '관련 활동을 끊었어요')}
          >
            연결 끊기
          </Button>
        </section>
      )}
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="related-search">활동 찾기</FieldLabel>
          <Input
            id="related-search"
            type="search"
            value={query}
            placeholder="활동 이름"
            autoComplete="off"
            onChange={(event) => {
              setPicked(null);
              setQuery(event.target.value);
            }}
          />
        </Field>
      </FieldGroup>
      {picked ? (
        <section className="flex flex-col gap-2">
          <Text as="p" variant="innerTitle">
            {picked.name}
          </Text>
          <Text as="p" variant="caption" tone="muted">
            {picked.program.name}
          </Text>
          <div className="flex flex-col gap-2">
            <Button
              size="lg"
              block
              disabled={set.isPending}
              onClick={() =>
                run({ activityId: picked.id }, '관련 활동을 골랐어요')
              }
            >
              이 회차만
            </Button>
            {picked.program.id !== activity.program.id && (
              <Button
                size="lg"
                variant="outline"
                block
                disabled={set.isPending}
                onClick={() =>
                  run(
                    { programId: picked.program.id },
                    '관련 시리즈를 골랐어요',
                  )
                }
              >
                {picked.program.name} 전체(시리즈)
              </Button>
            )}
          </div>
          <Button
            variant="plain"
            className="self-start"
            onClick={() => setPicked(null)}
          >
            다른 활동 찾기
          </Button>
        </section>
      ) : query.trim() === '' ? null : search.isPending ? (
        <Skeleton className="h-[120px] w-full rounded-xl" />
      ) : results.length === 0 ? (
        <Text as="p" variant="body" tone="muted">
          찾는 활동이 없어요
        </Text>
      ) : (
        <ItemGroup aria-label="찾은 활동">
          {results.map((item) => (
            <ListRow
              key={item.id}
              title={item.name}
              subtitle={item.program.name}
              onClick={() => setPicked(item)}
            />
          ))}
        </ItemGroup>
      )}
    </div>
  );
}
