// 제공자 클라이언트 id(공개 값). NEXT_PUBLIC_ 값은 빌드할 때 화면 코드에 들어간다. 비어 있으면 그 버튼을 숨긴다.
export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '';
/** 애플 Services ID(Apple JS의 clientId). 서버 APPLE_CLIENT_IDS에도 들어 있어야 한다(ID 토큰 aud) */
export const APPLE_SERVICES_ID =
  process.env.NEXT_PUBLIC_APPLE_SERVICES_ID ?? '';
export const DISCORD_CLIENT_ID =
  process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID ?? '';

/** 디스코드가 돌려보내는 이 웹의 주소. 서버 DISCORD_REDIRECT_URIS와 디스코드 포털에 글자 그대로 등록한다(포트 포함). */
export const DISCORD_CALLBACK_PATH = '/auth/discord/callback';

/** 로그인해야 들어가는 화면. 메뉴에서 누르면 이동하지 않고 로그인 시트를 열고, 주소로 바로 열면 그 위에 띄운다. */
const SIGNED_IN_ONLY = [
  '/qr',
  '/contacts',
  '/cards',
  '/profile',
  '/profile/edit',
  '/settings',
  '/settings/account',
  '/settings/theme',
  '/settings/notifications',
  '/settings/calendar',
  '/settings/affiliations',
  '/settings/blocks',
  '/settings/follows',
  '/timetable',
  '/notifications',
];

export const needsSignIn = (path: string) => {
  const pathname = path.split(/[?#]/)[0];
  // 프로젝트 상세(/projects/{id}), 직접 개설(/open 아래 만들기 · 수정)처럼 그 아래 주소가 모두 로그인해야 하는 앞부분
  return (
    SIGNED_IN_ONLY.includes(pathname) ||
    pathname === '/open' ||
    pathname.startsWith('/open/') ||
    // 명함: 내 명함 하나(/cards/{id}) · 받은 명함(/contacts/{id}). 옛 주소(/cards/mine 등)는 redirects가 먼저 넘긴다.
    // 교환(/x) · 게스트 화면(/guest/cards)은 회원이 아닌 사람에게 보여야 해 막지 않는다
    pathname.startsWith('/cards/') ||
    pathname.startsWith('/contacts/') ||
    pathname.startsWith('/projects/') ||
    // 활동의 참가자 목록(확정된 참가자끼리) · 내 팀
    /^\/activities\/[^/]+\/(people|team)$/.test(pathname)
  );
};
