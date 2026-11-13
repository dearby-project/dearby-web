import { useState } from 'react';
import {
  useUpdateProfile,
  type CurrentJob,
  type MyProfile,
} from '@/entities/profile';
import { errorMessage } from '@/shared/api';
import {
  draftChanged,
  draftOf,
  jobKey,
  withCurrentJob,
  type JobDraft,
} from './jobs';

/** 현직업 대화상자가 보이는 것: 폼(조직 · 직무 · 직급 줄), 조직 고르기, 직무 고르기, 직급 고르기 */
export type JobView = 'form' | 'organization' | 'job' | 'rank';

const EMPTY: JobDraft = { organization: null, job: null, rank: null };

/** 같은 조직인지: 목록에서 고른 조직은 id, 이름으로 더한 조직은 이름 */
const sameOrganization = (
  a: JobDraft['organization'],
  b: NonNullable<JobDraft['organization']>,
) =>
  a !== null &&
  (a.id !== null || b.id !== null ? a.id === b.id : a.name === b.name);

/**
 * 현직업 대화상자(추가 · 고치기)의 상태와 동작. saved가 있으면 그 현직업을 고치고(휴지통 · 변경 되돌리기), 없으면 하나 더한다.
 * 폼 보기에서 조직 · 직무 줄을 누르면 같은 대화상자 안에서 고르기 보기로 바뀌고, 고르면 폼으로 돌아온다(돌아오면 눌렀던 줄에 초점).
 * 조직을 다른 조직으로 바꾸면 직급은 비운다(직급은 고른 조직에서 쓰는 직급 맥락에 붙는다). 직무는 그대로 둔다.
 * 저장은 바로 되고(현직업 배열만 보낸다) 같은 조직 · 직무를 두 번 더하는 것 같은 서버 400은 미리 가르지 않고 안내문(detail)을 그대로 보인다
 */
export function useCurrentJobDialog({
  saved,
  onDone,
}: {
  saved: CurrentJob | undefined;
  onDone: () => void;
}) {
  // 연 때의 현직업(되돌리기 · 지우기 기준). 앞 저장으로 순서가 밀려도 키로 다시 찾는다
  const [original] = useState(() => (saved ? draftOf(saved) : undefined));
  const [key] = useState(() => (saved ? jobKey(saved) : null));
  const [draft, setDraft] = useState<JobDraft>(original ?? EMPTY);
  const [view, setView] = useState<JobView>('form');
  const [confirming, setConfirming] = useState(false);
  const save = useUpdateProfile();
  const remove = useUpdateProfile();

  // 고르기에서 돌아오면 눌렀던 줄로 초점을 옮긴다(고르기 보기가 사라지며 초점이 대화상자 상자로 떨어지지 않게). 폼이 다시 그려진 뒤에 옮긴다
  const [opened, setOpened] = useState<JobView>('form');
  const toForm = () => {
    setView('form');
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>(`[data-row="${opened}"]`)?.focus(),
    );
  };

  const changed = draftChanged(original, draft);
  const body = (next: JobDraft | null) => (latest: MyProfile) =>
    withCurrentJob(latest, key, next);

  const pick = (next: Partial<JobDraft>) => {
    setDraft({ ...draft, ...next });
    toForm();
  };

  return {
    editing: original !== undefined,
    draft,
    view,
    open: (next: JobView) => {
      setOpened(next);
      setView(next);
    },
    back: toForm,
    changed,
    clearJob: () => setDraft({ ...draft, job: null }),
    clearRank: () => setDraft({ ...draft, rank: null }),
    pickOrganization: (organization: NonNullable<JobDraft['organization']>) =>
      pick({
        organization,
        rank: sameOrganization(draft.organization, organization)
          ? draft.rank
          : null,
      }),
    pickJob: (job: JobDraft['job']) => pick({ job }),
    pickRank: (rank: JobDraft['rank']) => pick({ rank }),
    revert: () => {
      save.reset();
      if (original) setDraft(original);
    },
    submit: () => save.mutate(body(draft), { onSuccess: onDone }),
    pending: save.isPending || remove.isPending,
    saveError:
      save.error && (!original || changed)
        ? errorMessage(save.error, '저장하지 못했어요. 다시 시도해 주세요')
        : undefined,
    confirming,
    setConfirming,
    openRemove: () => {
      remove.reset();
      setConfirming(true);
    },
    removing: remove.isPending,
    removeError: remove.error
      ? errorMessage(remove.error, '지우지 못했어요. 다시 시도해 주세요')
      : undefined,
    confirmRemove: () =>
      remove.mutate(body(null), {
        onSuccess: () => {
          setConfirming(false);
          onDone();
        },
      }),
  };
}
