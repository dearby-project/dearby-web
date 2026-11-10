import { ApiError } from '@/shared/api';

// 가져오기 오류 안내(서버 code마다). 서버가 그 가져오기를 꺼 두었으면(503 PROVIDER_DISABLED) 그 탭에서는 버튼을 숨긴다

export type ImportSource = 'google-play' | 'github' | 'github-app';

const disabledKey = (source: ImportSource) =>
  `dearby-${source}-import-disabled`;

/** 서버가 꺼 두었다고 답한 적이 있는지. 브라우저에서만 부른다(시트 안) */
export const isImportDisabled = (source: ImportSource) =>
  sessionStorage.getItem(disabledKey(source)) !== null;

const SOURCE_NAME: Record<ImportSource, string> = {
  'google-play': 'Play Console에서',
  github: 'GitHub에서',
  'github-app': '비공개 · 조직 저장소를',
};

const TOO_OFTEN = '너무 자주 가져왔어요. 잠시 뒤 다시 시도해 주세요';

const MESSAGES: Record<string, string> = {
  GOOGLE_PLAY_CODE_INVALID: 'Google 확인이 만료됐어요. 다시 가져와 주세요',
  GOOGLE_PLAY_SCOPE_MISSING:
    'Play Console 앱 보기 권한을 허용해야 가져올 수 있어요. 다시 가져오며 권한을 허용해 주세요',
  GOOGLE_PLAY_ACCESS_DENIED:
    '이 Google 계정으로는 Play Console을 볼 수 없어요. 다른 계정으로 다시 가져와 주세요',
  GOOGLE_PLAY_RATE_LIMITED: TOO_OFTEN,
  GITHUB_CODE_INVALID: 'GitHub 확인이 만료됐어요. 다시 가져와 주세요',
  SOCIAL_LINK_NOT_CONNECTED:
    'GitHub가 연결돼 있지 않아요. 연결한 뒤 가져와 주세요',
  GITHUB_ACCOUNT_NOT_FOUND:
    '연결한 GitHub 계정을 찾을 수 없어요. 프로필 수정에서 GitHub를 끊고 다시 연결해 주세요',
  GITHUB_ACCOUNT_MISMATCH:
    '연결한 GitHub 계정과 다른 계정이에요. 연결한 계정으로 다시 가져와 주세요',
  GITHUB_REPOSITORIES_RATE_LIMITED: TOO_OFTEN,
  GITHUB_RATE_LIMITED: TOO_OFTEN,
  // GitHub 연결(POST /v1/social-links/github)
  SOCIAL_LINK_ALREADY_CONNECTED:
    '다른 GitHub 계정이 이미 연결돼 있어요. 프로필 수정에서 끊은 뒤 다시 연결해 주세요',
};

/**
 * 가져오기 실패 안내. 꺼 둔 가져오기(503 PROVIDER_DISABLED)는 기억해 두어 버튼을 숨기게 한다.
 * 모르는 오류(502·연결 실패 등)는 잠시 뒤 다시 하라고만 알린다
 */
export function importErrorMessage(source: ImportSource, error: unknown) {
  if (error instanceof ApiError) {
    if (error.code === 'PROVIDER_DISABLED') {
      sessionStorage.setItem(disabledKey(source), '1');
      return `지금은 ${SOURCE_NAME[source]} 가져올 수 없어요`;
    }
    if (error.code && MESSAGES[error.code]) return MESSAGES[error.code];
    if (error.status === 429) return TOO_OFTEN;
  }
  return `${SOURCE_NAME[source]} 가져오지 못했어요. 잠시 뒤 다시 시도해 주세요`;
}

/** GitHub 연결 실패 안내(프로필 수정의 연결과 같은 말). 400(기본 이메일 미인증 등)은 서버 안내를 그대로 보인다 */
export function connectErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.code === 'PROVIDER_DISABLED') {
      sessionStorage.setItem(disabledKey('github'), '1');
      return '지금은 GitHub를 연결할 수 없어요';
    }
    if (error.code && MESSAGES[error.code]) return MESSAGES[error.code];
    if (error.status === 401)
      return 'GitHub 연결을 확인하지 못했어요. 처음부터 다시 연결해 주세요';
    if (error.detail) return error.detail;
  }
  return '연결하지 못했어요. 다시 시도해 주세요';
}
