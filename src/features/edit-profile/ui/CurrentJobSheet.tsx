'use client';

import {
  Button,
  FieldGroup,
  Icon,
  ItemGroup,
  ListRow,
  Sheet,
  Text,
} from '@dearby/design-system';
import type { CurrentJob } from '@/entities/profile';
import { useJobCategories } from '@/entities/job-category';
import {
  AdaptiveSheetContent,
  ChangeActions,
  ConfirmDialog,
} from '@/shared/ui';
import { useCategoryPicker } from '../model/use-category-picker';
import { useCurrentJobSheet } from '../model/use-current-job-sheet';
import { useOrganizationPicker } from '../model/use-organization-picker';
import { CategoryPicker } from './CategoryPicker';
import { OrganizationPicker } from './OrganizationPicker';

/** 고르기 보기 맨 위의 돌아가기 줄 */
function Back({ onClick }: { onClick: () => void }) {
  return (
    <Button
      type="button"
      variant="plain"
      size="sm"
      icon="back"
      className="-ml-2 self-start"
      onClick={onClick}
    >
      현직업
    </Button>
  );
}

/** 조직 고르기 보기. 검색 상태는 이 보기가 열려 있는 동안만 둔다 */
function OrganizationView({
  onBack,
  ...pick
}: {
  onBack: () => void;
  onPick: (organization: {
    id: string | null;
    name: string;
    path: string[];
  }) => void;
}) {
  const picker = useOrganizationPicker();
  return (
    <div className="flex flex-col gap-3 pt-2">
      <Back onClick={onBack} />
      <OrganizationPicker
        query={picker.query}
        onQueryChange={picker.setQuery}
        name={picker.name}
        items={picker.items}
        searching={picker.searching}
        failed={picker.error}
        onRetry={picker.retry}
        canAdd={picker.canAdd}
        hasNext={picker.hasNext}
        loadingMore={picker.loadingMore}
        onLoadMore={picker.loadMore}
        onPick={(item) =>
          pick.onPick({
            id: item.id,
            name: item.name,
            path: item.ancestorNames,
          })
        }
        onAdd={(name) => pick.onPick({ id: null, name, path: [] })}
      />
    </div>
  );
}

/** 직무 고르기 보기(하나만 고르면 바로 돌아간다) */
function JobView({
  selectedId,
  onBack,
  onPick,
}: {
  selectedId: string | undefined;
  onBack: () => void;
  onPick: (job: { id: string; name: string }) => void;
}) {
  const categories = useJobCategories();
  const picker = useCategoryPicker(categories.data);
  return (
    <div className="flex flex-col gap-3 pt-2">
      <Back onClick={onBack} />
      <CategoryPicker
        placeholder="직무 검색"
        query={picker.query}
        onQueryChange={picker.setQuery}
        rows={picker.rows}
        searching={picker.searching}
        isPicked={(id) => id === selectedId}
        onPick={(row) => onPick({ id: row.id, name: row.name })}
        loading={categories.isPending}
        failed={categories.isError}
        onRetry={() => void categories.refetch()}
        emptyText="맞는 직무가 없어요"
      />
    </div>
  );
}

/**
 * 현직업 시트(추가 · 고치기, 좁으면 바텀시트 넓으면 대화상자): 조직(필수) · 직무(선택) 줄. 줄을 누르면 같은 시트 안에서 고르기 보기로 바뀌고
 * 고르면 폼으로 돌아온다. 고치기는 아래 줄 왼쪽 휴지통(확인 대화상자로 한 번 묻는다)과 바꾼 게 있을 때만 변경 되돌리기 · 적용하기, 추가는 조직이 있을 때 누를 수 있는 추가 하나.
 * 저장은 바로 된다(현직업 배열만 보낸다). 상태와 동작은 model/use-current-job-sheet.ts에 있고 이 화면은 그리기와 입력 전달만 한다
 */
export function CurrentJobSheet({
  open,
  onOpenChange,
  saved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  saved: CurrentJob | undefined;
}) {
  const sheet = useCurrentJobSheet({
    saved,
    onDone: () => onOpenChange(false),
  });
  const { draft, view } = sheet;
  const { organization } = draft;
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <AdaptiveSheetContent
        title={
          view === 'organization'
            ? '조직 고르기'
            : view === 'job'
              ? '직무 고르기'
              : sheet.editing
                ? '현직업 수정'
                : '현직업 추가'
        }
      >
        {view === 'organization' ? (
          <OrganizationView
            onBack={() => sheet.setView('form')}
            onPick={(next) =>
              sheet.pickOrganization(
                next.id === null
                  ? { id: null, name: next.name }
                  : { id: next.id, name: next.name, path: next.path },
              )
            }
          />
        ) : view === 'job' ? (
          <JobView
            selectedId={draft.job?.id}
            onBack={() => sheet.setView('form')}
            onPick={sheet.pickJob}
          />
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (organization && (sheet.changed || !sheet.editing))
                sheet.submit();
            }}
            className="flex flex-col gap-4 pt-2"
          >
            <FieldGroup>
              <ItemGroup>
                <ListRow
                  title="조직"
                  subtitle={
                    organization &&
                    'path' in organization &&
                    organization.path.length > 0
                      ? organization.path.join(' › ')
                      : undefined
                  }
                  trailing={
                    <>
                      <Text
                        variant="bodyLarge"
                        tone={organization ? 'default' : 'muted'}
                        truncate
                      >
                        {organization?.name ?? '필수'}
                      </Text>
                      <Icon name="chevronRight" className="size-4" />
                    </>
                  }
                  onClick={() => sheet.setView('organization')}
                />
                <ListRow
                  title="직무"
                  trailing={
                    <Text
                      variant="bodyLarge"
                      tone={draft.job ? 'default' : 'muted'}
                      truncate
                    >
                      {draft.job?.name ?? '선택'}
                    </Text>
                  }
                  onClick={() => sheet.setView('job')}
                  action={
                    draft.job && (
                      <Button
                        type="button"
                        variant="plain"
                        size="icon-sm"
                        icon="close"
                        aria-label="직무 지우기"
                        onClick={sheet.clearJob}
                      />
                    )
                  }
                />
              </ItemGroup>
            </FieldGroup>
            {sheet.saveError && (
              <Text variant="caption" tone="destructive" role="alert">
                {sheet.saveError}
              </Text>
            )}
            {sheet.editing ? (
              <ChangeActions
                changed={sheet.changed}
                pending={sheet.pending}
                invalid={!organization}
                onRevert={sheet.revert}
                remove={{ label: '현직업 지우기', onClick: sheet.openRemove }}
              />
            ) : (
              <Button
                type="submit"
                size="lg"
                block
                disabled={!organization || sheet.pending}
              >
                추가
              </Button>
            )}
          </form>
        )}
        {sheet.editing && (
          <ConfirmDialog
            open={sheet.confirming}
            onOpenChange={sheet.setConfirming}
            title="현직업 지우기"
            message="프로필에서 빠져요. 다시 넣을 수 있어요"
            action="지우기"
            variant="destructive-fill"
            pending={sheet.removing}
            error={sheet.removeError}
            onConfirm={sheet.confirmRemove}
          />
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}
