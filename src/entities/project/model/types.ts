// 프로젝트 API(dearby-server docs/api/project.md)의 모양 중 웹이 쓰는 칸

/** 링크 종류(화면의 App Store·Google Play·서비스)와 그 종류가 정하는 플랫폼 */
export type AppLinkType = 'APP_STORE' | 'GOOGLE_PLAY' | 'WEB';
export type AppPlatform = 'IOS' | 'ANDROID' | 'WEB';
export type RepositoryRole = 'OWNER' | 'CONTRIBUTOR';

/**
 * 관련 앱. url은 서버가 저장하는 모양으로 바꾼 주소다. App Store에서 찾은 앱만 iconUrl·developer가 있고(나머지는 이름 첫 글자),
 * released는 App Store에서 찾았으면 true, 그 밖은 알 수 없어 null이다.
 * 미리 보기(GET /v1/related-apps/preview)도 같은 모양이고, 찾지 못했으면 name이 null이다
 */
export type RelatedApp = {
  appLinkType: AppLinkType;
  appPlatform: AppPlatform;
  url: string;
  name: string | null;
  iconUrl: string | null;
  developer: string | null;
  released: boolean | null;
  /** 어떻게 넣었는지. 1단계는 모두 링크로 넣은 LINK(화면의 직접 입력)이고, 2단계에서 콘솔로 불러온 앱의 값이 더해진다 */
  appSource: string;
  /** App Store에 처음 출시한 시각(ISO 8601). 미리 보기에만 오고 찾지 못한 앱·Google Play·웹은 null이다. 작업 기간 제안에만 쓴다 */
  firstReleasedAt?: string | null;
};

/** Play Console에서 불러온 내 앱(POST /v1/related-apps/google-play). name은 콘솔에 적힌 제목이고 비어 있으면 null, url은 저장하는 모양의 스토어 주소 */
export type PlayApp = { packageName: string; name: string | null; url: string };

/**
 * App Store Connect에서 불러온 내 앱(POST /v1/related-apps/app-store-connect). appId는 앱 번호(숫자),
 * name · bundleId는 비어 있으면 null, url은 저장하는 모양의 App Store 주소(https://apps.apple.com/app/id{appId}, 나라 없음)
 */
export type AppStoreConnectApp = {
  appId: string;
  bundleId: string | null;
  name: string | null;
  url: string;
};

/** GitHub 저장소. fullName은 소유자/저장소 */
export type Repository = { fullName: string; repositoryRole: RepositoryRole };

/**
 * 가져올 수 있는 GitHub 저장소(dearby-server docs/api/profile.md "GitHub 저장소 목록·가져오기").
 * owned는 저장소 소유자가 연결한 계정인지, createdAt·pushedAt은 작업 기간 제안의 근거(포크는 포크한 시각, push가 없으면 null)
 */
export type GitHubRepository = {
  fullName: string;
  private: boolean;
  owned: boolean;
  fork: boolean;
  createdAt: string;
  pushedAt: string | null;
};

/** 서버에 보내는 인가 결과(GitHub App 사용자 인가) */
export type AuthorizationCode = {
  code: string;
  codeVerifier: string;
  redirectUri: string;
};

export type Project = {
  id: string;
  name: string;
  /** 작업 기간의 시작·끝 연·월("2025-03"). to가 null이면 진행 중 */
  from: string;
  to: string | null;
  relatedApps: RelatedApp[];
  gitHubRepositories: Repository[];
};

/** 만들기·고치기 본문(폼 통째). 빠진 관련 앱·저장소는 지워진다 */
export type ProjectBody = {
  name: string;
  from: string;
  to: string | null;
  relatedApps: { url: string; name: string | null }[];
  gitHubRepositories: Repository[];
};
