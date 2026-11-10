import type {
  AppLinkType,
  AppPlatform,
  ContributionCounts,
  RelatedApp,
  Repository,
  RepositoryRole,
} from '../model/types';

const month = (yearMonth: string) => {
  const [year, value] = yearMonth.split('-').map(Number);
  return { year, label: `${value}월` };
};

/** 작업 기간: 2025년 3월 ~ 진행 중, 같은 해면 끝의 연도를 뺀다(2025년 9월 ~ 11월) */
export function period(from: string, to: string | null) {
  const start = month(from);
  const startLabel = `${start.year}년 ${start.label}`;
  if (!to) return `${startLabel} ~ 진행 중`;
  if (to === from) return startLabel;
  const end = month(to);
  return `${startLabel} ~ ${end.year === start.year ? '' : `${end.year}년 `}${end.label}`;
}

/** 플랫폼의 화면 이름 */
export const PLATFORM_LABEL: Record<AppPlatform, string> = {
  IOS: 'iOS',
  ANDROID: 'Android',
  WEB: '웹',
};

/** 링크 종류의 화면 이름 */
export const LINK_TYPE_LABEL: Record<AppLinkType, string> = {
  APP_STORE: 'App Store',
  GOOGLE_PLAY: 'Google Play',
  WEB: '서비스',
};

/** 관련 앱의 보조 줄: 플랫폼 · 링크 종류(iOS · App Store, 웹 · 서비스) */
export const appKind = (app: Pick<RelatedApp, 'appPlatform' | 'appLinkType'>) =>
  `${PLATFORM_LABEL[app.appPlatform]} · ${LINK_TYPE_LABEL[app.appLinkType]}`;

const REPOSITORY_ROLE_LABEL: Record<RepositoryRole, string> = {
  OWNER: '소유자',
  CONTRIBUTOR: '기여자',
};

/**
 * 저장소 줄의 역할(시안 ㉙-u7 "소유자 · 확인됨"): 서버가 GitHub 기록으로 확인한 역할만 확인됨을 붙이고,
 * 확인되지 않은 역할(사용자가 고르던 때의 옛 값)은 역할만 보인다. 역할이 없거나 모르는 값이면 null(줄 없음)
 */
export function repositoryRoleLabel(
  repository: Pick<Repository, 'repositoryRole' | 'verified'>,
) {
  const role = repository.repositoryRole
    ? REPOSITORY_ROLE_LABEL[repository.repositoryRole]
    : undefined;
  if (!role) return null;
  return repository.verified ? `${role} · 확인됨` : role;
}

/**
 * 기여 수 한 줄: "내 커밋 128 · PR 12 · 이슈 5 · 11월 10일 기준". 얻지 못한 칸(null)은 빼고 0은 보인다.
 * 셋 다 없으면 null(부르는 쪽이 세지 못함을 정한다). 센 시각은 저장한 숫자에만 있다(해가 다르면 연도부터, 사용자 시간대)
 */
export function contributionLabel({
  countedAt,
  ...counts
}: ContributionCounts & Pick<Repository, 'countedAt'>) {
  const parts = [
    counts.commitCount !== null && `커밋 ${counts.commitCount}`,
    counts.pullRequestCount !== null && `PR ${counts.pullRequestCount}`,
    counts.issueCount !== null && `이슈 ${counts.issueCount}`,
  ].filter(Boolean);
  if (parts.length === 0) return null;
  const at = countedAt ? new Date(countedAt) : null;
  const day =
    at && Number.isFinite(at.getTime())
      ? `${at.getFullYear() === new Date().getFullYear() ? '' : `${at.getFullYear()}년 `}${at.getMonth() + 1}월 ${at.getDate()}일 기준`
      : null;
  return `내 ${[...parts, day].filter(Boolean).join(' · ')}`;
}
