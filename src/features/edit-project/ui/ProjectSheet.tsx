'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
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
  useDeleteProject,
  useSaveProject,
  type Project,
  type ProjectBody,
  type RelatedApp,
  type Repository,
} from '@/entities/project';
import { errorMessage } from '@/shared/api';
import {
  AdaptiveSheetContent,
  ChangeActions,
  ConfirmDialog,
  StatusText,
} from '@/shared/ui';
import { MAX_ITEMS } from '../config';
import { useContributionCounts } from '../model/contributions';
import { countErrorMessage } from '../model/import-errors';
import {
  suggestPeriod,
  type PeriodSuggestion,
  type RepositoryDates,
} from '../lib/suggest-period';
import { AppAddSheet } from './AppAddSheet';
import { RepositoryAddSheet } from './RepositoryAddSheet';
import {
  formatYearMonth,
  toYearMonth,
  yearOptions,
  YearMonthSelect,
} from './YearMonthSelect';

/** 폼에 새로 넣은 저장소. 역할 · 확인 · 기여 수는 저장할 때 서버가 정하므로 비워 둔다 */
const newRepository = (fullName: string): Repository => ({
  fullName,
  repositoryRole: null,
  verified: false,
  commitCount: null,
  issueCount: null,
  pullRequestCount: null,
  countedAt: null,
});

const IMPORT_REQUIRED =
  '세지 못한 저장소가 비공개 · 조직 저장소면 저장소 추가에서 비공개 · 조직 저장소를 다시 가져온 뒤 세어 주세요. 이름이 바뀌었으면 새 이름으로 넣어 주세요';

/** 지금 폼에 든 저장소 · 앱 가운데 날짜를 아는 것(이 폼에서 가져온 저장소, 미리 보기로 넣은 App Store 앱)으로 제안을 셈한다 */
const suggestionOf = (
  apps: RelatedApp[],
  repositories: Repository[],
  dates: Record<string, RepositoryDates>,
) =>
  suggestPeriod(
    repositories.flatMap(({ fullName }) => dates[fullName] ?? []),
    apps.flatMap((app) => app.firstReleasedAt ?? []),
  );

const BASIS_LABEL: Record<PeriodSuggestion['basis'], string> = {
  repository: '가져온 저장소의 만든 날과 마지막 push',
  app: 'App Store 첫 출시일',
};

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
 * 관련 앱·저장소는 하위 시트로 넣고 줄의 빼기로 뺀다. 저장은 폼 통째(고치기는 PUT)다.
 * 작업 기간 제안(#79, 규칙은 lib/suggest-period): 가져온 저장소 · App Store 앱의 날짜로 기간을 셈해 작업 기간 아래에 보인다.
 * 기간이 비어 있거나 앞 제안 그대로면 넣을 때 바로 채우고, 사용자가 넣은 기간은 덮어쓰지 않고 "적용"으로만 바꾼다. 날짜는 저장하지 않는다.
 * 기여 수(#95): 저장소를 넣으면 그 저장소들을 한 번 세어 줄에 보이고, 얻지 못한 칸이 있으면 묶음 아래 다시 세기로 한 번에 센다.
 * 숫자는 서버가 기록해 저장할 때 붙이므로, 고치기에서 새로 센 숫자가 있으면 바꾼 것으로 쳐 적용하기를 보인다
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
  const [name, setName] = useState(project?.name ?? '');
  const [from, setFrom] = useState(() => toYearMonth(project?.from ?? null));
  const [to, setTo] = useState(() => toYearMonth(project?.to ?? null));
  const [apps, setApps] = useState(project?.relatedApps ?? []);
  const [repositories, setRepositories] = useState(
    project?.gitHubRepositories ?? [],
  );
  // 이 폼에서 가져온 저장소의 날짜(작업 기간 제안의 근거, 저장하지 않는다)
  const [dates, setDates] = useState<Record<string, RepositoryDates>>({});
  const [adding, setAdding] = useState<'app' | 'repository' | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [years] = useState(() => yearOptions([from.year, to.year]));
  const save = useSaveProject(project?.id);
  const contributions = useContributionCounts();
  // 세는 중인 요청을 기다리는 동안(저장 전)
  const [finishing, setFinishing] = useState(false);
  // 지우기는 휴지통 줄과 확인 대화상자가 함께 본다: 지우는 동안(목록 다시 받기까지) 휴지통을 막아 진행 중인 지우기를 reset하지 않게 한다
  const remove = useDeleteProject(project?.id ?? '');

  const body: ProjectBody = {
    name: name.trim(),
    from: formatYearMonth(from) ?? '',
    to: formatYearMonth(to),
    relatedApps: apps.map((app) => ({ url: app.url, name: app.name })),
    gitHubRepositories: repositories.map(({ fullName }) => ({ fullName })),
  };
  // 세기를 기다린 뒤에는 그사이 바꾼 입력까지 보내야 하므로 보낼 때 최신 본문을 읽는다
  const latestBody = useRef(body);
  useEffect(() => {
    latestBody.current = body;
  });
  // 기다리는 동안 시트를 닫아 폼이 사라졌으면(저장하지 않고 닫기 포함) 보내지 않는다
  const alive = useRef(true);
  useEffect(() => {
    // 개발 모드(StrictMode)는 효과를 지웠다 다시 돌리므로 돌 때마다 되살린다
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const [initialBody] = useState(() => JSON.stringify(body));
  const unsaved =
    JSON.stringify(body) !== initialBody ||
    contributions.hasNew(repositories.map(({ fullName }) => fullName));
  useEffect(() => onUnsavedChange(unsaved), [unsaved, onUnsavedChange]);
  // 연·월 문자열("2025-03")은 글자 순서가 시간 순서다
  const backwards = body.from !== '' && body.to !== null && body.to < body.from;

  const suggestion = suggestionOf(apps, repositories, dates);
  const suggested =
    suggestion !== null &&
    suggestion.from === body.from &&
    suggestion.to === body.to;
  const applyPeriod = (next: PeriodSuggestion) => {
    setFrom(toYearMonth(next.from));
    setTo(toYearMonth(next.to));
  };
  /** 앱 · 저장소를 넣은 뒤: 기간이 비어 있거나 앞 제안 그대로일 때만 새 제안으로 채운다 */
  const fillPeriod = (next: PeriodSuggestion | null) => {
    const empty = !from.year && !from.month && !to.year;
    if (next && (empty || suggested)) applyPeriod(next);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    // 고치기는 바꾼 게 없으면 보내지 않는다(입력 칸이 하나라 Enter가 폼을 보낸다)
    if (backwards || (project && !unsaved) || finishing) return;
    // 세는 중이면 끝나기를 기다린다: 서버가 센 기록이 있어야 저장할 때 숫자가 붙는다(실패해도 저장한다)
    setFinishing(true);
    await contributions.settled();
    if (!alive.current) return;
    setFinishing(false);
    save.mutate(latestBody.current, { onSuccess: onSaved });
  };

  // 다시 세기: 얻지 못한 칸이 있는 저장소를 한 번에 센다(누를 때만)
  const recount = repositories
    .map(contributions.shown)
    .filter(contributions.missing)
    .map(({ fullName }) => fullName);
  const counting = repositories.some(({ fullName }) =>
    contributions.counting(fullName),
  );
  const importRequired = repositories.some(({ fullName }) =>
    contributions.importRequired(fullName),
  );
  const recounting = repositories.some(({ fullName }) =>
    contributions.counted(fullName),
  );

  return (
    <>
      <form onSubmit={submit} className="flex flex-col gap-6 pb-1 pt-2">
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="project-name">이름</FieldLabel>
            <Input
              id="project-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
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
                value={from}
                onChange={setFrom}
                years={years}
                empty="연도"
                required
              />
            </Field>
            <Field orientation="horizontal">
              <FieldLabel htmlFor="project-to">끝</FieldLabel>
              <YearMonthSelect
                id="project-to"
                label="끝"
                value={to}
                onChange={setTo}
                years={years}
                empty="진행 중"
              />
            </Field>
          </FieldGroup>
          <FieldError className="px-4">
            {backwards && '끝은 시작과 같은 달이거나 그 뒤여야 해요'}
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
              {!suggestion
                ? null
                : suggested
                  ? `${BASIS_LABEL[suggestion.basis]}로 제안한 기간이에요. 바꿀 수 있어요`
                  : `${BASIS_LABEL[suggestion.basis]}로 본 제안: ${period(suggestion.from, suggestion.to)}`}
            </StatusText>
            {suggestion && !suggested && (
              <Button
                type="button"
                variant="mint"
                size="sm"
                className="shrink-0"
                aria-label={`제안한 기간 ${period(suggestion.from, suggestion.to)} 적용`}
                onClick={() => applyPeriod(suggestion)}
              >
                적용
              </Button>
            )}
          </div>
        </FieldSet>

        <FieldSet className="min-w-0">
          <FieldLegend>관련 앱</FieldLegend>
          <ItemGroup>
            {apps.map((app, index) => (
              <RelatedAppRow
                key={app.url}
                app={app}
                end={
                  <RemoveButton
                    label={`${app.name} 빼기`}
                    onClick={() => setApps(apps.filter((_, i) => i !== index))}
                  />
                }
              />
            ))}
            {apps.length < MAX_ITEMS && (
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
            {repositories.map((repository, index) => (
              <RepositoryRow
                key={repository.fullName}
                repository={contributions.shown(repository)}
                counting={contributions.counting(repository.fullName)}
                countFailed={contributions.counted(repository.fullName)}
                end={
                  <RemoveButton
                    label={`${repository.fullName} 빼기`}
                    onClick={() =>
                      setRepositories(
                        repositories.filter((_, i) => i !== index),
                      )
                    }
                  />
                }
              />
            ))}
            {repositories.length < MAX_ITEMS && (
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
            {counting ? '기여 수를 세는 중' : ''}
          </span>
          {(contributions.error || importRequired) && (
            <Text variant="caption" tone="muted" className="px-4">
              {contributions.error
                ? countErrorMessage(contributions.error)
                : IMPORT_REQUIRED}
            </Text>
          )}
          {recount.length > 0 && !counting && contributions.available && (
            <Button
              type="button"
              variant="mint"
              size="sm"
              className="self-start"
              onClick={() => contributions.count(recount)}
            >
              {recounting || contributions.error
                ? '기여 수 다시 세기'
                : '기여 수 세기'}
            </Button>
          )}
        </FieldSet>

        <div className="flex flex-col gap-2">
          {save.error && (!project || unsaved) && (
            <Text variant="caption" tone="destructive" role="alert">
              {errorMessage(
                save.error,
                '저장하지 못했어요. 다시 시도해 주세요',
              )}
            </Text>
          )}
          {/* 고치기는 휴지통과 바꾼 게 있을 때만 되돌리기 · 적용하기(#65 · #69), 만들기는 이름 · 시작이 맞을 때 누를 수 있는 추가 하나 */}
          {!project ? (
            <Button
              type="submit"
              size="lg"
              block
              disabled={
                !body.name ||
                !body.from ||
                backwards ||
                save.isPending ||
                finishing
              }
              aria-busy={finishing || undefined}
            >
              추가
            </Button>
          ) : (
            <ChangeActions
              changed={unsaved}
              pending={save.isPending || remove.isPending || finishing}
              invalid={!body.name || !body.from || backwards}
              onRevert={onRevert}
              remove={{
                label: '프로젝트 지우기',
                onClick: () => {
                  remove.reset();
                  setDeleting(true);
                },
              }}
              autoFocusRemove={reverted}
            />
          )}
        </div>
      </form>
      {/* 지우기 확인(아래 줄 휴지통이 열고 앞 실패를 지운다). 확인 대화상자로 한 번 묻고 지운다 */}
      {project && (
        <ConfirmDialog
          open={deleting}
          onOpenChange={setDeleting}
          title="프로젝트 지우기"
          message="지운 프로젝트는 되돌릴 수 없어요"
          action="지우기"
          variant="destructive-fill"
          pending={remove.isPending}
          error={
            remove.error
              ? errorMessage(
                  remove.error,
                  '지우지 못했어요. 다시 시도해 주세요',
                )
              : undefined
          }
          onConfirm={() =>
            remove.mutate(undefined, {
              onSuccess: () => {
                setDeleting(false);
                onDeleted();
              },
            })
          }
        />
      )}
      {/* 하위 시트의 폼 제출이 React 트리를 따라 이 폼까지 올라오지 않게 폼 밖에 둔다 */}
      <AppAddSheet
        open={adding === 'app'}
        onOpenChange={(open) => setAdding(open ? 'app' : null)}
        added={apps.map((app) => app.url)}
        onAdd={(added) => {
          const next = [...apps, ...added];
          setApps(next);
          fillPeriod(suggestionOf(next, repositories, dates));
        }}
      />
      <RepositoryAddSheet
        open={adding === 'repository'}
        onOpenChange={(open) => setAdding(open ? 'repository' : null)}
        added={repositories.map((repository) => repository.fullName)}
        onAdd={(added) => {
          const next = [
            ...repositories,
            ...added.map(({ fullName }) => newRepository(fullName)),
          ];
          contributions.count(
            contributions.notCounted(added.map(({ fullName }) => fullName)),
          );
          const nextDates = { ...dates };
          for (const repository of added)
            if ('createdAt' in repository)
              nextDates[repository.fullName] = repository;
          setRepositories(next);
          setDates(nextDates);
          fillPeriod(suggestionOf(apps, next, nextDates));
        }}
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
