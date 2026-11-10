// 서버가 꺼 두었다고 답한(503 PROVIDER_DISABLED) 연결 · 가져오기는 그 탭에서 버튼을 숨긴다.
// 이름은 서버 설정 단위다: github(GitHub 연결과 공개 저장소 목록이 같은 설정) · discord · google-play · github-app

const key = (name: string) => `dearby-${name}-disabled`;

/** 꺼 두었다고 답한 적이 있는지. 브라우저에서만 부른다 */
export const isProviderOff = (name: string) =>
  sessionStorage.getItem(key(name)) !== null;

/** 꺼 두었다고 기억한다. 그리는 중이 아니라 이벤트 · effect에서 부른다 */
export const markProviderOff = (name: string) =>
  sessionStorage.setItem(key(name), '1');
