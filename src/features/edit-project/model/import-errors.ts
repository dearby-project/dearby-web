import { ApiError } from '@/shared/api';
import { isProviderOff, markProviderOff } from '@/shared/lib';

// 가져오기 오류 안내(서버 code마다). 서버가 그 가져오기를 꺼 두었으면(503 PROVIDER_DISABLED) 그 탭에서는 버튼을 숨긴다.
// app-store-connect는 서버 설정이 없어(키는 사용자가 가져온다) 숨기지 않는다.
// github는 GitHub 연결과 공개 저장소 목록(같은 서버 설정이라 프로필 수정의 연결 버튼과 같은 기억을 쓴다), github-app은 비공개 · 조직 저장소 가져오기

export type ImportSource =
  'app-store-connect' | 'google-play' | 'github' | 'github-app';

/** 서버가 꺼 두었다고 답한 적이 있는지. 브라우저에서만 부른다(시트 안) */
export const isImportDisabled = (source: ImportSource) => isProviderOff(source);

/** 꺼 두었다는 답(503 PROVIDER_DISABLED)이면 기억한다. 이벤트 · effect에서 부르고, 기억했는지를 돌려준다 */
export function rememberDisabled(source: ImportSource, error: unknown) {
  const disabled =
    error instanceof ApiError && error.code === 'PROVIDER_DISABLED';
  if (disabled) markProviderOff(source);
  return disabled;
}

const SOURCE_NAME: Record<ImportSource, string> = {
  'app-store-connect': 'App Store Connect에서',
  'google-play': 'Play Console에서',
  github: 'GitHub에서',
  'github-app': '비공개 · 조직 저장소를',
};

const TOO_OFTEN = '너무 자주 가져왔어요. 잠시 뒤 다시 시도해 주세요';

const MESSAGES: Record<string, string> = {
  // App Store Connect 불러오기(dearby-server docs/api/project.md). 코드 이름이 바뀌면 여기만 고친다.
  // INVALID는 서버가 확인 요청의 모양을 받지 않은 것(Apple을 부르지 않음)이고, 이 웹이 만드는 요청에서는 기기 시계가 어긋났을 때뿐이다.
  // REJECTED는 Apple이 거절한 것
  APP_STORE_CONNECT_TOKEN_INVALID:
    '확인 요청이 받아들여지지 않았어요. 기기 시계가 맞는지 확인하고 다시 시도해 주세요',
  APP_STORE_CONNECT_RATE_LIMITED: TOO_OFTEN,
  APP_STORE_CONNECT_TOKEN_REJECTED:
    'App Store Connect가 이 키를 받아 주지 않았어요. 키 파일과 키 ID, 팀 키라면 Issuer ID가 맞는지 확인해 주세요',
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
  // GitHub 기여 수 세기(POST /v1/social-links/github/contributions). 연결 · 계정 404와 GITHUB_RATE_LIMITED는 위 것을 함께 쓴다
  GITHUB_CONTRIBUTIONS_RATE_LIMITED:
    '기여 수를 너무 자주 세었어요. 잠시 뒤 다시 세어 주세요',
  // GitHub 연결(POST /v1/social-links/github)
  SOCIAL_LINK_ALREADY_CONNECTED:
    '다른 GitHub 계정이 이미 연결돼 있어요. 프로필 수정에서 끊은 뒤 다시 연결해 주세요',
};

/** 가져오기 실패 안내. 모르는 오류(502·연결 실패 등)는 잠시 뒤 다시 하라고만 알린다 */
export function importErrorMessage(source: ImportSource, error: unknown) {
  if (error instanceof ApiError) {
    if (error.code === 'PROVIDER_DISABLED')
      return `지금은 ${SOURCE_NAME[source]} 가져올 수 없어요`;
    if (error.code && MESSAGES[error.code]) return MESSAGES[error.code];
    if (error.status === 429) return TOO_OFTEN;
  }
  return `${SOURCE_NAME[source]} 가져오지 못했어요. 잠시 뒤 다시 시도해 주세요`;
}

/** GitHub 연결 실패 안내(프로필 수정의 연결과 같은 말). 400(기본 이메일 미인증 등)은 서버 안내를 그대로 보인다 */
export function connectErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.code === 'PROVIDER_DISABLED')
      return '지금은 GitHub를 연결할 수 없어요';
    if (error.code && MESSAGES[error.code]) return MESSAGES[error.code];
    if (error.status === 401)
      return 'GitHub 연결을 확인하지 못했어요. 처음부터 다시 연결해 주세요';
    if (error.detail) return error.detail;
  }
  return '연결하지 못했어요. 다시 시도해 주세요';
}

/**
 * 기여 수 세기 실패 안내(저장은 막지 않는다). 404(프로필 없음 · GitHub 연결 없음 · 연결한 계정이 없어짐)와
 * 429(세기 횟수 · GitHub 한도)는 위 문장, 그 밖(502 · 연결 실패)은 잠시 뒤 다시 세라고만 알린다
 */
export function countErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.code === 'PROVIDER_DISABLED')
      return '지금은 기여 수를 셀 수 없어요';
    if (error.code === 'PROFILE_NOT_FOUND')
      return '프로필을 먼저 만들어 주세요';
    // 연결이 없으면 "가져와"가 아니라 세기로 말한다
    if (error.code === 'SOCIAL_LINK_NOT_CONNECTED')
      return 'GitHub를 연결하면 기여 수를 셀 수 있어요';
    if (error.code && MESSAGES[error.code]) return MESSAGES[error.code];
    if (error.status === 429) return TOO_OFTEN;
  }
  return '기여 수를 세지 못했어요. 잠시 뒤 다시 세어 주세요';
}
