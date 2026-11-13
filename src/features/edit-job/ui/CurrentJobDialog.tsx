'use client';

import { useState, type ReactNode } from 'react';
import { Button, Sheet, Text } from '@dearby/design-system';
import { useJobCategories } from '@/entities/job-category';
import type { CurrentJob } from '@/entities/profile';
import {
  AdaptiveSheetContent,
  ChangeActions,
  ConfirmDialog,
} from '@/shared/ui';
import type { JobDraft } from '../model/jobs';
import { useCategoryPicker } from '../model/use-category-picker';
import { useCurrentJobDialog } from '../model/use-current-job-dialog';
import { useOrganizationPicker } from '../model/use-organization-picker';
import { useRankPicker } from '../model/use-rank-picker';
import { CategoryPicker } from './CategoryPicker';
import { FieldRow } from './FieldRow';
import { OrganizationPicker } from './OrganizationPicker';
import { RankPicker } from './RankPicker';

/** 고르기 보기의 틀: 목록(children) 아래 "고르기" 버튼. 고른 값이 있어야 누를 수 있고 누르면 그 값으로 확정해 폼으로 돌아간다 */
function PickView({
  selected,
  onPick,
  children,
}: {
  selected: boolean;
  onPick: () => void;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 pt-2">
      {children}
      <Button
        type="button"
        size="lg"
        block
        disabled={!selected}
        onClick={onPick}
      >
        고르기
      </Button>
    </div>
  );
}

/** 조직 고르기 보기: 고르면 선택만 바뀌고 "고르기"로 확정해 폼으로 돌아간다. 검색 상태는 이 보기가 열려 있는 동안만 둔다 */
function OrganizationView({
  current,
  onPick,
}: {
  current: JobDraft['organization'];
  onPick: (organization: NonNullable<JobDraft['organization']>) => void;
}) {
  const picker = useOrganizationPicker();
  const [selected, setSelected] = useState(current);
  return (
    <PickView selected={!!selected} onPick={() => selected && onPick(selected)}>
      <OrganizationPicker
        query={picker.query}
        onQueryChange={picker.setQuery}
        name={picker.name}
        items={picker.items}
        stale={picker.stale}
        failed={picker.failed}
        onRetry={picker.retry}
        canAdd={picker.canAdd}
        hasNext={picker.hasNext}
        loadingMore={picker.loadingMore}
        moreFailed={picker.moreFailed}
        onLoadMore={picker.loadMore}
        selected={selected}
        onSelect={setSelected}
      />
    </PickView>
  );
}

/** 직무 고르기 보기(하나만, "고르기"로 확정) */
function JobView({
  current,
  onPick,
}: {
  current: JobDraft['job'];
  onPick: (job: NonNullable<JobDraft['job']>) => void;
}) {
  const categories = useJobCategories();
  const picker = useCategoryPicker(categories.data);
  const [selected, setSelected] = useState(current);
  return (
    <PickView selected={!!selected} onPick={() => selected && onPick(selected)}>
      <CategoryPicker
        label="직무 검색"
        placeholder="직무 검색"
        query={picker.query}
        onQueryChange={picker.setQuery}
        rows={picker.rows}
        searching={picker.searching}
        isPicked={(id) => id === selected?.id}
        onSelect={(row) => setSelected({ id: row.id, name: row.name })}
        loading={categories.isPending}
        failed={categories.isError}
        onRetry={() => void categories.refetch()}
        emptyText="맞는 직무가 없어요"
      />
    </PickView>
  );
}

/** 직급 고르기 보기(하나만, "고르기"로 확정): 고른 조직에서 쓸 직급을 먼저, 그 아래 다른 직급을 보인다 */
function RankView({
  organizationId,
  current,
  onPick,
}: {
  organizationId: string | null;
  current: JobDraft['rank'];
  onPick: (rank: NonNullable<JobDraft['rank']>) => void;
}) {
  const picker = useRankPicker(organizationId);
  const [selected, setSelected] = useState(current);
  return (
    <div className="flex flex-col gap-4 pt-2">
      <RankPicker
        query={picker.query}
        onQueryChange={picker.setQuery}
        sections={picker.sections}
        selectedId={selected?.id}
        onSelect={setSelected}
        loading={picker.loading}
        failed={picker.failed}
        onRetry={picker.retry}
      />
      <Button
        type="button"
        size="lg"
        block
        disabled={!selected}
        onClick={() => selected && onPick(selected)}
      >
        고르기
      </Button>
    </div>
  );
}

/**
 * 현직업 대화상자(시안 웹 "현직업 수정", 추가도 같은 모양, 좁으면 바텀시트): 조직(필수) · 직무 · 직급(선택) 줄(값 + 꺾쇠). 줄을 누르면 같은 대화상자 안에서
 * 고르기 보기(뒤로 + 제목 + 검색 + 목록 + "고르기")로 바뀌고 고르면 폼으로 돌아온다. 고치기는 아래 줄 왼쪽 휴지통(확인 대화상자로 한 번 묻는다)과
 * 바꾼 게 있을 때만 변경 되돌리기 · 적용하기, 추가는 조직이 있을 때 누를 수 있는 추가 하나. 저장은 바로 된다(현직업 배열만 보낸다).
 * 상태와 동작은 model/use-current-job-dialog.ts에 있고 이 화면은 그리기와 입력 전달만 한다
 */
export function CurrentJobDialog({
  open,
  onOpenChange,
  saved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  saved: CurrentJob | undefined;
}) {
  const dialog = useCurrentJobDialog({
    saved,
    onDone: () => onOpenChange(false),
  });
  const { draft, view } = dialog;
  const { organization } = draft;
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <AdaptiveSheetContent
        title={
          view === 'organization'
            ? '조직'
            : view === 'job'
              ? '직무'
              : view === 'rank'
                ? '직급'
                : dialog.editing
                  ? '현직업 수정'
                  : '현직업 추가'
        }
        back={view === 'form' ? undefined : dialog.back}
      >
        {view === 'organization' ? (
          <OrganizationView
            current={organization}
            onPick={dialog.pickOrganization}
          />
        ) : view === 'job' ? (
          <JobView current={draft.job} onPick={dialog.pickJob} />
        ) : view === 'rank' ? (
          <RankView
            organizationId={organization?.id ?? null}
            current={draft.rank}
            onPick={dialog.pickRank}
          />
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (organization) dialog.submit();
            }}
            className="flex flex-col gap-4 pt-2"
          >
            <div className="overflow-hidden rounded-md border border-border [&>div+div]:border-t [&>div+div]:border-border">
              <FieldRow
                row="organization"
                label="조직"
                value={organization?.name}
                sub={organization?.path.join(' › ') || undefined}
                required
                onOpen={() => dialog.open('organization')}
              />
              <FieldRow
                row="job"
                label="직무"
                value={draft.job?.name}
                onOpen={() => dialog.open('job')}
                onClear={dialog.clearJob}
              />
              <FieldRow
                row="rank"
                label="직급"
                value={draft.rank?.name}
                onOpen={() => dialog.open('rank')}
                onClear={dialog.clearRank}
              />
            </div>
            {dialog.saveError && (
              <Text variant="caption" tone="destructive" role="alert">
                {dialog.saveError}
              </Text>
            )}
            {dialog.editing ? (
              <ChangeActions
                changed={dialog.changed}
                pending={dialog.pending}
                invalid={!organization}
                onRevert={dialog.revert}
                remove={{ label: '현직업 지우기', onClick: dialog.openRemove }}
              />
            ) : (
              <Button
                type="submit"
                size="lg"
                block
                disabled={!organization || dialog.pending}
              >
                추가
              </Button>
            )}
          </form>
        )}
        {dialog.editing && (
          <ConfirmDialog
            open={dialog.confirming}
            onOpenChange={dialog.setConfirming}
            title="현직업 지우기"
            message="프로필에서 빠져요. 다시 넣을 수 있어요"
            action="지우기"
            variant="destructive-fill"
            pending={dialog.removing}
            error={dialog.removeError}
            onConfirm={dialog.confirmRemove}
          />
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}
