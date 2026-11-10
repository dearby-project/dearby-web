// "연결해서 가져오기"가 쓰는 공개 값(빌드할 때 화면 코드에 들어간다). 비어 있으면 그 버튼을 숨긴다.

/** Play Console 앱 목록 동의에 쓰는 구글 웹 클라이언트(구글 로그인과 같은 클라이언트) */
export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '';
/** Play Console의 내 앱 목록을 읽는 범위(dearby-server docs/api/project.md "Play Console에서 불러오기") */
export const GOOGLE_PLAY_SCOPE =
  'https://www.googleapis.com/auth/playdeveloperreporting';

/** GitHub 연결의 OAuth 앱(프로필 수정의 GitHub 연결과 같은 앱) */
export const GITHUB_CLIENT_ID = process.env.NEXT_PUBLIC_GITHUB_CLIENT_ID ?? '';
/** Dearby GitHub App의 Client ID와 이름(설치 주소 github.com/apps/<이름>). 둘 다 있어야 비공개·조직 저장소 가져오기를 보인다 */
export const GITHUB_APP_CLIENT_ID =
  process.env.NEXT_PUBLIC_GITHUB_APP_CLIENT_ID ?? '';
export const GITHUB_APP_NAME = process.env.NEXT_PUBLIC_GITHUB_APP_NAME ?? '';

export const GITHUB_AUTHORIZE_URL = 'https://github.com/login/oauth/authorize';
/** GitHub가 돌려보내는 이 웹의 주소(프로필 수정의 GitHub 연결과 같다). OAuth 앱·GitHub App의 콜백 주소와 서버 허용 목록에 글자 그대로 등록한다 */
export const GITHUB_CALLBACK_PATH = '/auth/github/callback';

/** 관련 앱·저장소는 프로젝트마다 10개까지(서버 규칙) */
export const MAX_ITEMS = 10;
