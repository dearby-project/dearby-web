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

const employmentLabel = (status: EmploymentStatus) =>
  EMPLOYMENT_STATUSES.find((item) => item.value === status)?.label ?? '';

/**
 * 머리 줄의 조직 글자: 조직 이름 하나. 학교 안 단위(종류가 학교이고 상위 조직이 있음: 단과대학 · 대학원 · 학과)는
 * 같은 이름이 여러 학교에 있어 맨 위 상위(학교 본체) 이름을 띄어 앞에 붙인다(서울대학교 컴퓨터공학부)
 */
function organizationLabel({ organization }: CurrentJob) {
  const school =
    organization.kind === 'SCHOOL' ? organization.ancestors[0] : undefined;
  return school ? `${school.name} ${organization.name}` : organization.name;
}

/**
 * 현직업 하나의 머리 글자: `조직 · 직무 · 직급`(없는 것은 건너뛴다). 직무도 직급도 없을 때는 지금 상태가 학생일 때만 `조직 · 학생`처럼 붙인다
 */
function currentJobText(job: CurrentJob, status: EmploymentStatus | null) {
  const tail = [job.job?.name, job.rank?.name].filter(Boolean);
  if (tail.length === 0 && status === 'STUDENT')
    tail.push(employmentLabel(status));
  return [organizationLabel(job), ...tail].join(' · ');
}

/**
 * 구직 중 글자(서버 docs/api/profile.md "직업 줄의 글자"): 재직 + 구직 중이면 "이직 중", 그 밖에 구직 중이면 "구직 중", 구직 중이 아니면 없음.
 * jobSeeking이 true일 때만 켜진 것으로 읽는다(서버가 이 칸을 주기 전 응답은 칸이 없다)
 */
function seekingLabel(
  status: EmploymentStatus | null,
  jobSeeking: boolean | undefined,
) {
  if (jobSeeking !== true) return null;
  return status === 'EMPLOYED' ? '이직 중' : '구직 중';
}

/**
 * 프로필 머리 · 프로필 수정 "직업" 줄의 한 줄 글자(시안): 첫 현직업 `조직 · 직무 · 직급`, 더 있으면 끝에 ` 외 N`, 구직 중이면 끝에 ` · 이직 중`(또는 구직 중).
 * 현직업이 없으면 구직 중 글자만이고, 구직 중도 꺼져 있으면 지금 상태 이름이며, 상태도 없으면 빈 글자다
 */
export function headJobLine(profile: {
  employmentStatus: EmploymentStatus | null;
  currentJobs: CurrentJob[];
  jobSeeking?: boolean;
}) {
  const { employmentStatus, currentJobs, jobSeeking } = profile;
  const seeking = seekingLabel(employmentStatus, jobSeeking);
  const [first, ...others] = currentJobs;
  if (!first)
    return (
      seeking ?? (employmentStatus ? employmentLabel(employmentStatus) : '')
    );
  const line = currentJobText(first, employmentStatus);
  return [others.length > 0 ? `${line} 외 ${others.length}` : line, seeking]
    .filter(Boolean)
    .join(' · ');
}
