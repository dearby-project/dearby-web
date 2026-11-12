import type { CurrentJob, EmploymentStatus } from '../model/types';

/** 지금 상태의 화면 글자. 메뉴에서도 이 순서로 보인다 */
export const EMPLOYMENT_STATUSES: { value: EmploymentStatus; label: string }[] =
  [
    { value: 'EMPLOYED', label: '재직' },
    { value: 'STUDENT', label: '학생' },
    { value: 'FREELANCE', label: '프리랜서' },
    // 무직의 화면 글자(구직 중 · 쉬는 중 …)는 서버 #139에서 사용자가 아직 정하지 않았다. 정해지면 이 한 곳만 고친다
    { value: 'UNEMPLOYED', label: '무직' },
  ];

export const employmentLabel = (status: EmploymentStatus) =>
  EMPLOYMENT_STATUSES.find((item) => item.value === status)?.label ?? '';

/**
 * 조직 사슬 글자: 상위 조직 › … › 조직. 글자 폭을 재지 않는 규칙이라 세 플랫폼이 같은 글자가 나온다:
 * 상위 조직이 3곳 이상이면 맨 위와 바로 위만 남기고 가운데를 …로 줄이고, 2곳 이하면 모두 보인다
 */
export function organizationPath({ organization }: CurrentJob) {
  const above = organization.ancestors.map((ancestor) => ancestor.name);
  const shown =
    above.length >= 3 ? [above[0]!, '…', above[above.length - 1]!] : above;
  return [...shown, organization.name].join(' › ');
}

/**
 * 현직업 한 줄: `상위 › … › 바로 위 › 조직 · 직무 · 직급`. 직무가 없으면 `조직 · 직급`.
 * 직무도 직급도 없을 때는 지금 상태가 학생일 때만 `조직 · 학생`처럼 붙이고 그 밖은 조직만 보인다
 */
export function currentJobLine(
  job: CurrentJob,
  status: EmploymentStatus | null,
) {
  const tail = [job.job?.name, job.rank?.name].filter(Boolean);
  if (tail.length === 0 && status === 'STUDENT')
    tail.push(employmentLabel(status));
  return [organizationPath(job), ...tail].join(' · ');
}

/**
 * 프로필에 그릴 현직업 줄들(고른 순서). 현직업이 없으면 지금 상태 이름 한 줄이고, 상태도 없으면 빈 목록이다
 */
export function jobLines(profile: {
  employmentStatus: EmploymentStatus | null;
  currentJobs: CurrentJob[];
}) {
  const { employmentStatus, currentJobs } = profile;
  if (currentJobs.length > 0)
    return currentJobs.map((job) => currentJobLine(job, employmentStatus));
  return employmentStatus ? [employmentLabel(employmentStatus)] : [];
}
