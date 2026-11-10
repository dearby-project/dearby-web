// "연결해서 가져오기"가 쓰는 공개 값(빌드할 때 화면 코드에 들어간다). 비어 있으면 그 버튼을 숨긴다.

/** Play Console 앱 목록 동의에 쓰는 구글 웹 클라이언트(구글 로그인과 같은 클라이언트) */
export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '';
/** Play Console의 내 앱 목록을 읽는 범위(dearby-server docs/api/project.md "Play Console에서 불러오기") */
export const GOOGLE_PLAY_SCOPE =
  'https://www.googleapis.com/auth/playdeveloperreporting';

/** 관련 앱·저장소는 프로젝트마다 10개까지(서버 규칙) */
export const MAX_ITEMS = 10;
