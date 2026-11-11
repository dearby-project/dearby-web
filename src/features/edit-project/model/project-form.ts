import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  useDeleteProject,
  useSaveProject,
  type GitHubRepository,
  type Project,
  type ProjectBody,
  type RelatedApp,
  type Repository,
} from '@/entities/project';
import { errorMessage } from '@/shared/api';
import {
  suggestionOf,
  type PeriodSuggestion,
  type RepositoryDates,
} from '../lib/suggest-period';
import { formatYearMonth, toYearMonth, yearOptions } from '../lib/year-month';
import { useContributionCounts } from './contributions';
import { countErrorMessage } from './import-errors';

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

/**
 * 프로젝트 폼의 흐름: 입력 · 바꾼 것 · 작업 기간 제안 · 기여 수 · 저장 · 지우기.
 * 폼은 대상(과 되돌리기)마다 새로 그려지므로(ProjectSheet의 key) 처음 값은 그릴 때 한 번만 잡는다.
 * 작업 기간 제안(#79, 규칙은 lib/suggest-period): 기간이 비어 있거나 앞 제안 그대로면 넣을 때 바로 채우고,
 * 사용자가 넣은 기간은 덮어쓰지 않고 "적용"으로만 바꾼다. 날짜는 저장하지 않는다.
 * 기여 수(#95): 숫자는 서버가 기록해 저장할 때 붙이므로, 고치기에서 새로 센 숫자가 있으면 바꾼 것으로 친다
 */
export function useProjectForm({
  project,
  onUnsavedChange,
  onSaved,
  onDeleted,
}: {
  project?: Project;
  onUnsavedChange: (unsaved: boolean) => void;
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

  return {
    name,
    setName,
    from,
    setFrom,
    to,
    setTo,
    years,
    backwards,
    suggestion,
    suggested,
    applyPeriod,
    apps,
    removeApp: (index: number) => setApps(apps.filter((_, i) => i !== index)),
    addApps: (added: RelatedApp[]) => {
      const next = [...apps, ...added];
      setApps(next);
      fillPeriod(suggestionOf(next, repositories, dates));
    },
    repositories,
    removeRepository: (index: number) =>
      setRepositories(repositories.filter((_, i) => i !== index)),
    addRepositories: (added: ({ fullName: string } | GitHubRepository)[]) => {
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
    },
    contributions,
    counting,
    countNotice: contributions.error
      ? countErrorMessage(contributions.error)
      : importRequired
        ? IMPORT_REQUIRED
        : null,
    recount,
    recountLabel:
      recounting || contributions.error ? '기여 수 다시 세기' : '기여 수 세기',
    unsaved,
    invalid: !body.name || !body.from || backwards,
    finishing,
    submit,
    saving: save.isPending,
    // 만들기는 늘, 고치기는 바꾼 게 있을 때만 앞 저장 실패를 보인다
    saveError:
      save.error && (!project || unsaved)
        ? errorMessage(save.error, '저장하지 못했어요. 다시 시도해 주세요')
        : undefined,
    deleting,
    setDeleting,
    /** 휴지통: 앞 실패를 지우고 확인 대화상자를 연다 */
    openDelete: () => {
      remove.reset();
      setDeleting(true);
    },
    removing: remove.isPending,
    removeError: remove.error
      ? errorMessage(remove.error, '지우지 못했어요. 다시 시도해 주세요')
      : undefined,
    confirmDelete: () =>
      remove.mutate(undefined, {
        onSuccess: () => {
          setDeleting(false);
          onDeleted();
        },
      }),
  };
}
