// "연결해서 가져오기"가 쓰는 공개 값(빌드할 때 화면 코드에 들어간다). 비어 있으면 그 버튼을 숨긴다.

/** Play Console 앱 목록 동의에 쓰는 구글 웹 클라이언트(구글 로그인과 같은 클라이언트) */
export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '';
/** Play Console의 내 앱 목록을 읽는 범위(dearby-server docs/api/project.md "Play Console에서 불러오기") */
export const GOOGLE_PLAY_SCOPE =
  'https://www.googleapis.com/auth/playdeveloperreporting';

/** Dearby GitHub App의 Client ID와 이름(설치 주소 github.com/apps/<이름>). 둘 다 있어야 비공개·조직 저장소 가져오기를 보인다 */
export const GITHUB_APP_CLIENT_ID =
  process.env.NEXT_PUBLIC_GITHUB_APP_CLIENT_ID ?? '';
export const GITHUB_APP_NAME = process.env.NEXT_PUBLIC_GITHUB_APP_NAME ?? '';
/** 설치 주소. 팝업으로 열 때는 state를 붙인다 */
export const GITHUB_APP_INSTALL_URL = `https://github.com/apps/${encodeURIComponent(GITHUB_APP_NAME)}/installations/new`;

/** GitHub App 설치를 마친 탭(콜백 페이지)이 폼이 열린 탭에 보내는 알림의 이름. 조직 소유자에게 요청만 간 설치는 REQUESTED */
export const GITHUB_APP_INSTALLED = 'github-app-installed';
export const GITHUB_APP_REQUESTED = 'github-app-requested';

/** 관련 앱·저장소는 프로젝트마다 10개까지(서버 규칙) */
export const MAX_ITEMS = 10;
