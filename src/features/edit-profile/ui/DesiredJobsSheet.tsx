'use client';

import { Badge, Button, Sheet, Text } from '@dearby/design-system';
import { useJobCategories } from '@/entities/job-category';
import { type MyProfile } from '@/entities/profile';
import { AdaptiveSheetContent, ChangeActions } from '@/shared/ui';
import { useCategoryPicker } from '../model/use-category-picker';
import { useDesiredJobsSheet } from '../model/use-desired-jobs-sheet';
import { MAX_DESIRED_JOBS } from '../model/jobs';
import { CategoryPicker } from './CategoryPicker';

/**
 * 희망 직무 시트(다중 고르기, 최대 5): 위에 고른 것을 테두리 배지로 모아 x로 빼고, 아래 직무 나무에서 고르거나 뺀다(직군도 고른다).
 * 5개를 채우면 나머지는 누를 수 없다. "적용하기"는 바꾼 게 있을 때만 보이고 바로 저장한다(희망 직무 목록만 보낸다).
 * 상태와 동작은 model/use-desired-jobs-sheet.ts에 있다
 */
export function DesiredJobsSheet({
  open,
  onOpenChange,
  profile,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: MyProfile;
}) {
  const sheet = useDesiredJobsSheet({
    profile,
    onDone: () => onOpenChange(false),
  });
  const categories = useJobCategories();
  const picker = useCategoryPicker(categories.data);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <AdaptiveSheetContent title="희망 직무">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (sheet.changed) sheet.submit();
          }}
          className="flex flex-col gap-3 pt-2"
        >
          {sheet.picked.length > 0 && (
            <ul className="flex flex-wrap gap-1.5" aria-label="고른 희망 직무">
              {sheet.picked.map((job) => (
                <li key={job.id}>
                  <Badge variant="outline" className="gap-1 pr-1">
                    {job.name}
                    <Button
                      type="button"
                      variant="plain"
                      size="auto"
                      icon="close"
                      className="size-4"
                      aria-label={`${job.name} 빼기`}
                      onClick={() => sheet.remove(job.id)}
                    />
                  </Badge>
                </li>
              ))}
            </ul>
          )}
          <Text variant="caption" tone="muted">
            {sheet.picked.length} / {MAX_DESIRED_JOBS}
          </Text>
          <CategoryPicker
            placeholder="직무 검색"
            query={picker.query}
            onQueryChange={picker.setQuery}
            rows={picker.rows}
            searching={picker.searching}
            isPicked={sheet.isPicked}
            canPick={() => !sheet.full}
            onPick={(row) => sheet.toggle({ id: row.id, name: row.name })}
            loading={categories.isPending}
            failed={categories.isError}
            onRetry={() => void categories.refetch()}
            emptyText="맞는 직무가 없어요"
          />
          {sheet.error && (
            <Text variant="caption" tone="destructive" role="alert">
              {sheet.error}
            </Text>
          )}
          <ChangeActions
            changed={sheet.changed}
            pending={sheet.pending}
            onRevert={sheet.revert}
          />
        </form>
      </AdaptiveSheetContent>
    </Sheet>
  );
}
