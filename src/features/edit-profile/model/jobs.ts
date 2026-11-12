import {
  employmentLabel,
  type CurrentJob,
  type CurrentJobInput,
  type EmploymentStatus,
  type MyProfile,
  type ProfilePatch,
} from '@/entities/profile';

// 현직업 · 희망 직무 고치기 본문. 서버는 currentJobs · desiredJobIds를 배열 통째로 바꾸므로(docs/api/profile.md "고치기") 보내는 순간의 최신
// 프로필(캐시)로 배열 전체를 만든다. 바꾸지 않은 줄도 organizationId · jobId · rankId를 현재 값 그대로 싣는다: rankId를 빼면 그 줄의 직급이 지워지고,
// 이름으로 더했던 미확인 조직도 id로 보낸다(이름으로 다시 보내면 그 사이 확인된 조직은 이름으로 찾지 않아 미확인 조직이 새로 생긴다)

/** 현직업을 다시 찾는 키: 서버의 유일 키 (조직, 직무). 응답의 현직업에는 id가 없다 */
export const jobKey = (job: CurrentJob) =>
  `${job.organization.id}|${job.job?.id ?? ''}`;

/** 현직업 시트에서 고른 값. 조직은 목록에서 고른 것(id)이거나 목록에 없어 이름으로 새로 더하는 것(id 없음)이고, 추가에서 아직 안 골랐으면 null이다 */
export type JobDraft = {
  organization:
    | { id: string; name: string; path: string[] }
    | { id: null; name: string }
    | null;
  job: { id: string; name: string } | null;
  rank: { id: string; name: string } | null;
};

/** 저장된 현직업 → 시트 값 */
export const draftOf = (job: CurrentJob): JobDraft => ({
  organization: {
    id: job.organization.id,
    name: job.organization.name,
    path: job.organization.ancestors.map((ancestor) => ancestor.name),
  },
  job: job.job && { id: job.job.id, name: job.job.name },
  rank: job.rank && { id: job.rank.id, name: job.rank.name },
});

const sameValues = (a: JobDraft, b: JobDraft) =>
  a.organization?.id === b.organization?.id &&
  a.organization?.name === b.organization?.name &&
  a.job?.id === b.job?.id &&
  a.rank?.id === b.rank?.id;

/** 시트 값이 저장된 값과 다른지 */
export const draftChanged = (saved: JobDraft | undefined, draft: JobDraft) =>
  !saved || !sameValues(saved, draft);

const inputOfSaved = (job: CurrentJob): CurrentJobInput => ({
  organizationId: job.organization.id,
  ...(job.job && { jobId: job.job.id }),
  ...(job.rank && { rankId: job.rank.id }),
});

/** 시트 값 → 보낼 현직업. 조직을 아직 안 골랐으면 null */
const inputOfDraft = (draft: JobDraft | null): CurrentJobInput | null => {
  if (!draft?.organization) return null;
  const { organization, job, rank } = draft;
  return {
    ...(organization.id !== null
      ? { organizationId: organization.id }
      : { organizationName: organization.name.trim() }),
    ...(job && { jobId: job.id }),
    ...(rank && { rankId: rank.id }),
  };
};

/**
 * 현직업 배열 본문. key가 없으면 끝에 더하고, 있으면 그 현직업을 next로 바꾼다(next가 null이면 뺀다).
 * 그 현직업이 이미 없으면(다른 곳에서 지움) null이라 보내지 않는다
 */
export function withCurrentJob(
  profile: MyProfile,
  key: string | null,
  next: JobDraft | null,
): ProfilePatch | null {
  const kept = profile.currentJobs;
  const changed = inputOfDraft(next);
  // 보낼 값이 있어야 하는데 조직이 비었으면 보내지 않는다(next가 null이면 빼기)
  if (next && !changed) return null;
  if (key === null)
    return {
      currentJobs: [...kept.map(inputOfSaved), ...(changed ? [changed] : [])],
    };
  if (!kept.some((job) => jobKey(job) === key)) return null;
  return {
    currentJobs: kept.flatMap((job) =>
      jobKey(job) !== key ? [inputOfSaved(job)] : changed ? [changed] : [],
    ),
  };
}

/** 지금 상태 본문. 무직이면 서버가 현직업을 저절로 지우지 않으므로(400) 함께 비운다 */
export const withEmployment = (
  profile: MyProfile,
  status: EmploymentStatus | null,
): ProfilePatch => ({
  employmentStatus: status,
  ...(status === 'UNEMPLOYED' && profile.currentJobs.length > 0
    ? { currentJobs: [] }
    : {}),
});

/** 무직으로 바꾸며 지워질 현직업 수를 알리는 확인 문장 */
export const unemployedMessage = (count: number) =>
  `${employmentLabel('UNEMPLOYED')}으로 바꾸면 현직업 ${count}개가 함께 지워져요`;

/** 직업이 하나라도 있는지. 모두 비면 서버가 공개 여부를 늘 false로 둔다 */
export const hasJob = (profile: MyProfile) =>
  profile.employmentStatus !== null ||
  profile.currentJobs.length > 0 ||
  profile.desiredJobs.length > 0;

/** 현직업은 5개까지(서버 규칙) */
export const MAX_CURRENT_JOBS = 5;

/** 희망 직무도 정리한 뒤 5개까지 */
export const MAX_DESIRED_JOBS = 5;
