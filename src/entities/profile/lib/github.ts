import { GITHUB_CALLBACK_PATH } from '@/shared/lib';

/**
 * GitHub 연결의 인가 값(dearby-server docs/api/profile.md "GitHub 연결"). 프로필 수정의 GitHub 연결과
 * 프로젝트 폼의 "GitHub 연결하고 가져오기"가 함께 쓴다. GitHub App(저장소 가져오기)은 주소 · 콜백이 같고 Client ID만 다르다
 */
export const GITHUB_OAUTH = {
  /** OAuth 앱의 공개 Client ID. 빌드할 때 화면 코드에 들어가고, 비어 있으면 연결 버튼을 숨긴다 */
  clientId: process.env.NEXT_PUBLIC_GITHUB_CLIENT_ID ?? '',
  authorizeUrl: 'https://github.com/login/oauth/authorize',
  // scope 없이 공개 정보(login·id)만 읽는다. GitHub에 로그인돼 있어도 연결할 계정을 고르게 한다(#19)
  params: { prompt: 'select_account' },
  /** 돌아오는 이 웹의 주소. 서버 redirect URI 목록과 OAuth 앱 · GitHub App의 콜백 주소에 글자 그대로 등록한다(포트 포함) */
  callbackPath: GITHUB_CALLBACK_PATH,
} as const;
