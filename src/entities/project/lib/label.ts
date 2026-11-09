import type {
  AppLinkType,
  AppPlatform,
  RelatedApp,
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

export const REPOSITORY_ROLE_LABEL: Record<RepositoryRole, string> = {
  OWNER: '소유자',
  CONTRIBUTOR: '기여자',
};
