'use client';

import { Button, Sheet, Text } from '@dearby/design-system';
import { useJobCategories } from '@/entities/job-category';
import type { MyProfile } from '@/entities/profile';
import { AdaptiveSheetContent } from '@/shared/ui';
import { useCategoryPicker } from '../model/use-category-picker';
import { useDesiredJobsDialog } from '../model/use-desired-jobs-dialog';
import { CategoryPicker } from './CategoryPicker';

/**
 * 희망 직무 대화상자(다중 고르기, 최대 5, 웹 시안에 없어 직급 고르기와 같은 모양): 위 검색 칸, 아래 체크 목록(직군도 고른다), 아래 "고르기".
 * 지금 고른 희망 직무가 체크된 채 열려 거기서 빼고 더한다. 5개를 채우면 나머지는 누를 수 없다. "고르기"는 바꾼 게 있을 때 누를 수 있고 바로 저장한다
 * (희망 직무 목록만 보낸다). 상태와 동작은 model/use-desired-jobs-dialog.ts에 있다
 */
export function DesiredJobsDialog({
  open,
  onOpenChange,
  profile,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: MyProfile;
}) {
  const dialog = useDesiredJobsDialog({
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
            if (dialog.changed) dialog.submit();
          }}
          className="flex flex-col gap-4 pt-2"
        >
          <CategoryPicker
            label="직무 검색"
            placeholder="직무 검색"
            query={picker.query}
            onQueryChange={picker.setQuery}
            rows={picker.rows}
            searching={picker.searching}
            multiple
            isPicked={dialog.isPicked}
            canPick={() => !dialog.full}
            onSelect={(row) => dialog.toggle({ id: row.id, name: row.name })}
            loading={categories.isPending}
            failed={categories.isError}
            onRetry={() => void categories.refetch()}
            emptyText="맞는 직무가 없어요"
          />
          {dialog.error && (
            <Text variant="caption" tone="destructive" role="alert">
              {dialog.error}
            </Text>
          )}
          <Button
            type="submit"
            size="lg"
            block
            disabled={!dialog.changed || dialog.pending}
          >
            고르기
          </Button>
        </form>
      </AdaptiveSheetContent>
    </Sheet>
  );
}
