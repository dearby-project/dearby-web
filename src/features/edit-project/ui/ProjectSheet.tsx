'use client';

import { useState } from 'react';
import {
  Button,
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  Icon,
  Input,
  ItemGroup,
  ListRow,
  Sheet,
  Text,
} from '@dearby/design-system';
import {
  period,
  RelatedAppRow,
  RepositoryRow,
  type Project,
} from '@/entities/project';
import {
  AdaptiveSheetContent,
  ChangeActions,
  ConfirmDialog,
  StatusText,
} from '@/shared/ui';
import { MAX_ITEMS } from '../config';
import { suggestionStatus } from '../lib/suggest-period';
import { useProjectForm } from '../model/project-form';
import { AppAddSheet } from './AppAddSheet';
import { RepositoryAddSheet } from './RepositoryAddSheet';
import { YearMonthSelect } from './YearMonthSelect';

/**
 * 프로젝트 만들기·고치기 시트(시안 ㉙-u2, 좁으면 바텀시트, 넓으면 대화상자). project가 없으면 만든다.
 * 저장하지 않은 입력이 있으면 닫기(넓은 화면의 X)·Esc·바깥 누르기 모두 확인 대화상자로 한 번 묻는다(브라우저 confirm은 쓰지 않는다).
 * 만들기는 추가 하나, 고치기는 아래 줄 왼쪽 휴지통과 바꾼 게 있을 때만 변경 되돌리기 · 적용하기(#65 · #69). 추가 · 적용하면 닫히고, 고치기에서 지우면 닫은 뒤 onDeleted를 부른다
 */
export function ProjectSheet({
  open,
  onOpenChange,
  project,
  onDeleted,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project?: Project;
  onDeleted?: () => void;
}) {
  const [unsaved, setUnsaved] = useState(false);
  const [confirming, setConfirming] = useState(false);
  // 변경 되돌리기는 폼을 저장된 값으로 새로 그린다(#65). 다시 열면 0부터(되돌린 뒤 휴지통에 초점을 주는 것은 그 시트 안에서만)
  const [revision, setRevision] = useState(0);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setRevision(0);
  }
  // 저장하는 동안 닫으려다 묻는 대화상자가 뜬 채 저장이 끝나 닫혀도 다음에 열 때 묻지 않게 함께 내린다
  const close = () => {
    setConfirming(false);
    onOpenChange(false);
  };
  return (
    <Sheet
      open={open}
      onOpenChange={(next) =>
        next || !unsaved ? onOpenChange(next) : setConfirming(true)
      }
    >
      <AdaptiveSheetContent
        title={project ? '프로젝트 수정' : '프로젝트 추가'}
        size="large"
      >
        {/* 닫으면 내용이 사라져 다시 열 때 저장된 값부터 시작한다. 닫히는 동안(150ms) 다른 프로젝트를 열면
            내용이 남아 있으므로 대상마다 새 폼으로 그린다(앞 프로젝트의 입력으로 저장하지 않게) */}
        <ProjectForm
          key={`${project?.id ?? 'new'}-${revision}`}
          project={project}
          onUnsavedChange={setUnsaved}
          onRevert={() => setRevision((current) => current + 1)}
          reverted={revision > 0}
          onSaved={close}
          onDeleted={() => {
            close();
            onDeleted?.();
          }}
        />
        <ConfirmDialog
          open={confirming}
          onOpenChange={setConfirming}
          title="프로젝트 닫기"
          message="저장하지 않은 내용이 사라져요"
          action="저장하지 않고 닫기"
          variant="destructive-fill"
          onConfirm={close}
        />
      </AdaptiveSheetContent>
    </Sheet>
  );
}

/**
 * 프로젝트 폼: 이름 · 작업 기간(시작 필수, 끝을 비우면 진행 중) · 관련 앱 · GitHub 저장소. 최소는 이름과 시작이다.
 * 관련 앱·저장소는 하위 시트로 넣고 줄의 빼기로 뺀다. 저장은 폼 통째(고치기는 PUT)다. 흐름(입력 · 기간 제안 · 기여 수 · 저장 · 지우기)은 model의 useProjectForm
 */
function ProjectForm({
  project,
  onUnsavedChange,
  onRevert,
  reverted,
  onSaved,
  onDeleted,
}: {
  project?: Project;
  onUnsavedChange: (unsaved: boolean) => void;
  onRevert: () => void;
  /** 되돌리기로 새로 그린 폼이면 휴지통에 초점을 준다(눌렀던 되돌리기가 사라져 시트 상자로 가지 않게) */
  reverted: boolean;
  onSaved: () => void;
  onDeleted: () => void;
}) {
  const form = useProjectForm({
    project,
    onUnsavedChange,
    onSaved,
    onDeleted,
  });
  const [adding, setAdding] = useState<'app' | 'repository' | null>(null);
  const { suggestion, suggested, contributions } = form;

  return (
    <>
      <form onSubmit={form.submit} className="flex flex-col gap-6 pb-1 pt-2">
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="project-name">이름</FieldLabel>
            <Input
              id="project-name"
              value={form.name}
              onChange={(event) => form.setName(event.target.value)}
              maxLength={100}
              required
              autoComplete="off"
            />
          </Field>
        </FieldGroup>

        {/* fieldset은 기본 최소 폭이 내용 폭이라 긴 줄이 시트 밖으로 넘친다 */}
        <FieldSet className="min-w-0">
          <FieldLegend>작업 기간</FieldLegend>
          <FieldGroup>
            <Field orientation="horizontal">
              <FieldLabel htmlFor="project-from">시작</FieldLabel>
              <YearMonthSelect
                id="project-from"
                label="시작"
                value={form.from}
                onChange={form.setFrom}
                years={form.years}
                empty="연도"
                required
              />
            </Field>
            <Field orientation="horizontal">
              <FieldLabel htmlFor="project-to">끝</FieldLabel>
              <YearMonthSelect
                id="project-to"
                label="끝"
                value={form.to}
                onChange={form.setTo}
                years={form.years}
                empty="진행 중"
              />
            </Field>
          </FieldGroup>
          <FieldError className="px-4">
            {form.backwards && '끝은 시작과 같은 달이거나 그 뒤여야 해요'}
          </FieldError>
          {/* 알림 영역은 제안이 없을 때도 그려 둔다(글자가 바뀌어야 읽힌다). 적용 버튼은 알림 밖에 둔다 */}
          <div
            className={
              suggestion
                ? 'flex items-center justify-between gap-3 px-4'
                : 'contents'
            }
          >
            <StatusText className="px-0">
              {suggestionStatus(suggestion, suggested)}
            </StatusText>
            {suggestion && !suggested && (
              <Button
                type="button"
                variant="mint"
                size="sm"
                className="shrink-0"
                aria-label={`제안한 기간 ${period(suggestion.from, suggestion.to)} 적용`}
                onClick={() => form.applyPeriod(suggestion)}
              >
                적용
              </Button>
            )}
          </div>
        </FieldSet>

        <FieldSet className="min-w-0">
          <FieldLegend>관련 앱</FieldLegend>
          <ItemGroup>
            {form.apps.map((app, index) => (
              <RelatedAppRow
                key={app.url}
                app={app}
                end={
                  <RemoveButton
                    label={`${app.name} 빼기`}
                    onClick={() => form.removeApp(index)}
                  />
                }
              />
            ))}
            {form.apps.length < MAX_ITEMS && (
              <ListRow
                add
                icon="addCircle"
                title="앱 추가"
                trailing={<Icon name="chevronRight" className="size-4" />}
                onClick={() => setAdding('app')}
              />
            )}
          </ItemGroup>
        </FieldSet>

        <FieldSet className="min-w-0">
          <FieldLegend>GitHub 저장소</FieldLegend>
          <ItemGroup>
            {form.repositories.map((repository, index) => (
              <RepositoryRow
                key={repository.fullName}
                repository={contributions.shown(repository)}
                counting={contributions.counting(repository.fullName)}
                countFailed={contributions.counted(repository.fullName)}
                end={
                  <RemoveButton
                    label={`${repository.fullName} 빼기`}
                    onClick={() => form.removeRepository(index)}
                  />
                }
              />
            ))}
            {form.repositories.length < MAX_ITEMS && (
              <ListRow
                add
                icon="addCircle"
                title="저장소 추가"
                trailing={<Icon name="chevronRight" className="size-4" />}
                onClick={() => setAdding('repository')}
              />
            )}
          </ItemGroup>
          {/* 줄의 스켈레톤은 화면 읽기에서 숨으므로 세는 동안을 한 번 알린다 */}
          <span role="status" className="sr-only">
            {form.counting ? '기여 수를 세는 중' : ''}
          </span>
          {form.countNotice && (
            <Text variant="caption" tone="muted" className="px-4">
              {form.countNotice}
            </Text>
          )}
          {form.recount.length > 0 &&
            !form.counting &&
            contributions.available && (
              <Button
                type="button"
                variant="mint"
                size="sm"
                className="self-start"
                onClick={() => contributions.count(form.recount)}
              >
                {form.recountLabel}
              </Button>
            )}
        </FieldSet>

        <div className="flex flex-col gap-2">
          {form.saveError && (
            <Text variant="caption" tone="destructive" role="alert">
              {form.saveError}
            </Text>
          )}
          {/* 고치기는 휴지통과 바꾼 게 있을 때만 되돌리기 · 적용하기(#65 · #69), 만들기는 이름 · 시작이 맞을 때 누를 수 있는 추가 하나 */}
          {!project ? (
            <Button
              type="submit"
              size="lg"
              block
              disabled={form.invalid || form.saving || form.finishing}
              aria-busy={form.finishing || undefined}
            >
              추가
            </Button>
          ) : (
            <ChangeActions
              changed={form.unsaved}
              pending={form.saving || form.removing || form.finishing}
              invalid={form.invalid}
              onRevert={onRevert}
              remove={{ label: '프로젝트 지우기', onClick: form.openDelete }}
              autoFocusRemove={reverted}
            />
          )}
        </div>
      </form>
      {/* 지우기 확인(아래 줄 휴지통이 열고 앞 실패를 지운다). 확인 대화상자로 한 번 묻고 지운다 */}
      {project && (
        <ConfirmDialog
          open={form.deleting}
          onOpenChange={form.setDeleting}
          title="프로젝트 지우기"
          message="지운 프로젝트는 되돌릴 수 없어요"
          action="지우기"
          variant="destructive-fill"
          pending={form.removing}
          error={form.removeError}
          onConfirm={form.confirmDelete}
        />
      )}
      {/* 하위 시트의 폼 제출이 React 트리를 따라 이 폼까지 올라오지 않게 폼 밖에 둔다 */}
      <AppAddSheet
        open={adding === 'app'}
        onOpenChange={(open) => setAdding(open ? 'app' : null)}
        added={form.apps.map((app) => app.url)}
        onAdd={form.addApps}
      />
      <RepositoryAddSheet
        open={adding === 'repository'}
        onOpenChange={(open) => setAdding(open ? 'repository' : null)}
        added={form.repositories.map((repository) => repository.fullName)}
        onAdd={form.addRepositories}
      />
    </>
  );
}

// 지우는 버튼이라 시트가 닫힐 때 초점을 대신 받을 곳으로 먼저 고르지 않는다(AdaptiveSheetContent의 대체)
function RemoveButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      variant="plain"
      size="icon-sm"
      icon="close"
      aria-label={label}
      data-sheet-skip
      onClick={onClick}
    />
  );
}
