import { randomToken, sha256Base64Url } from './pkce';

// 팝업으로 받는 PKCE 인가 code. 폼을 쓰던 화면을 떠나지 않으려고 인가 화면을 새 창에 열고, 돌아온 콜백 페이지가
// code를 BroadcastChannel(같은 출처끼리만 닿는다)로 연 쪽에 넘긴 뒤 스스로 닫는다. verifier는 연 쪽에만 있다.
// window.opener에 기대지 않는다: 인가 화면이 COOP를 걸면 연 쪽과의 연결이 끊긴다

const CHANNEL = 'dearby-oauth-popup';
/** 팝업으로 시작한 인가의 state 앞머리. 콜백 페이지가 화면 이동으로 시작한 인가와 가른다 */
const STATE_PREFIX = 'popup.';

/** 서버에 보낼 인가 결과(GitHub 연결·저장소 가져오기 본문과 같은 모양) */
export type PopupCode = {
  code: string;
  codeVerifier: string;
  redirectUri: string;
};

type Message = {
  state: string;
  code: string | null;
  error: string | null;
  /** GitHub App 설치 화면에서 돌아왔으면 setup_action(install · update · request) */
  setup: string | null;
};
/** 인가의 답이 아닌 알림(GitHub App 설치를 마친 탭이 폼이 열린 탭에 알린다) */
type Notice = { notice: string };

/**
 * 인가 화면을 새 창에 열고 code를 기다린다. 누른 순간에 불러야 팝업 차단에 걸리지 않는다.
 * 창을 열지 못하면 오류, 사용자가 거절했거나(error=access_denied 등) signal로 그만두면 null이다.
 * 사용자가 창을 그냥 닫은 것은 알 수 없어(COOP가 걸린 창은 닫힌 것처럼 보인다) 부르는 쪽이 그만두기를 둔다
 */
export async function authorizeInPopup({
  authorizeUrl,
  clientId,
  params,
  callbackPath,
  signal,
}: {
  authorizeUrl: string;
  clientId: string;
  params?: Record<string, string>;
  callbackPath: string;
  signal: AbortSignal;
}): Promise<PopupCode | null> {
  // code_challenge 계산이 비동기라 빈 창부터 연다
  const popup = window.open('', '_blank', 'popup,width=520,height=720');
  if (!popup) throw new Error('팝업을 열지 못함');
  const codeVerifier = randomToken();
  const state = STATE_PREFIX + randomToken(16);
  const redirectUri = location.origin + callbackPath;
  const query = {
    ...params,
    client_id: clientId,
    redirect_uri: redirectUri,
    state,
    code_challenge: await sha256Base64Url(codeVerifier),
    code_challenge_method: 'S256',
  };
  const url = new URL(authorizeUrl);
  url.search = Object.entries(query)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&');

  return new Promise((resolve) => {
    const channel = new BroadcastChannel(CHANNEL);
    const finish = (code: string | null) => {
      channel.close();
      signal.removeEventListener('abort', abort);
      resolve(code ? { code, codeVerifier, redirectUri } : null);
    };
    const abort = () => {
      popup.close();
      finish(null);
    };
    channel.onmessage = ({ data }: MessageEvent<Message | Notice>) => {
      if ('state' in data && data.state === state)
        finish(data.error ? null : data.code);
    };
    signal.addEventListener('abort', abort);
    if (signal.aborted) return abort();
    popup.location.href = url.href;
  });
}

/** 설치 팝업의 결과: 바로 쓸 code(PKCE 없음), 설치는 끝났지만 쓸 code가 없음(installed), 조직 소유자에게 요청만 감(requested) */
export type InstallResult =
  { code: string; redirectUri: string } | 'installed' | 'requested';

/**
 * GitHub App 설치 화면을 새 창에 열고 끝나기를 기다린다(#95). 누른 순간에 불러야 팝업 차단에 걸리지 않는다.
 * 설치 주소에 무작위 state를 싣고, 설치 뒤 인가를 거쳐 돌아온 콜백의 state가 이것과 같을 때만 그 code를 돌려준다.
 * GitHub가 state를 돌려주지 않거나(콜백 페이지가 notices의 알림을 보낸다) 다른 state로 돌아온 설치는 code를 버리고 installed다
 * (조직 소유자에게 요청만 갔으면 requested).
 * 창을 열지 못하면 오류, signal로 그만두면 null이다
 */
export function installInPopup({
  installUrl,
  callbackPath,
  notices,
  signal,
}: {
  installUrl: string;
  callbackPath: string;
  /** state 없이 돌아온 설치를 콜백 페이지가 알리는 이름 */
  notices: { installed: string; requested: string };
  signal: AbortSignal;
}): Promise<InstallResult | null> {
  const popup = window.open('', '_blank', 'popup,width=1020,height=720');
  if (!popup) return Promise.reject(new Error('팝업을 열지 못함'));
  const state = STATE_PREFIX + randomToken(16);
  const url = new URL(installUrl);
  url.searchParams.set('state', state);
  const redirectUri = location.origin + callbackPath;

  return new Promise((resolve) => {
    const channel = new BroadcastChannel(CHANNEL);
    const finish = (result: InstallResult | null) => {
      channel.close();
      signal.removeEventListener('abort', abort);
      resolve(result);
    };
    const abort = () => {
      popup.close();
      finish(null);
    };
    channel.onmessage = ({ data }: MessageEvent<Message | Notice>) => {
      if ('notice' in data) {
        if (data.notice === notices.installed) finish('installed');
        if (data.notice === notices.requested) finish('requested');
        return;
      }
      if (data.state === state) {
        // GitHub가 setup_action 없이 돌려보내도 우리 state면 그 code를 쓴다
        if (data.setup === 'request') return finish('requested');
        return finish(
          data.code ? { code: data.code, redirectUri } : 'installed',
        );
      }
      // 다른 state로 돌아온 설치는 code를 버린다. 인가 팝업(같은 채널)의 답은 setup이 없어 넘긴다
      if (data.setup)
        finish(data.setup === 'request' ? 'requested' : 'installed');
    };
    signal.addEventListener('abort', abort);
    if (signal.aborted) return abort();
    popup.location.href = url.href;
  });
}

/** 팝업으로 받는 인가(GitHub 연결 · GitHub App)가 돌아오는 이 웹의 주소. 화면 이동으로 하는 GitHub 연결도 같은 주소를 쓴다 */
export const GITHUB_CALLBACK_PATH = '/auth/github/callback';

/**
 * 지금 주소가 팝업으로 시작한 인가의 답인지: 콜백 경로이고 state가 팝업의 것일 때만.
 * 이 창은 답을 넘기고 바로 닫히므로 세션 refresh를 보내지 않는다. 다른 화면에 같은 state가 붙어 들어온 것은 해당하지 않는다
 */
export const isPopupReturn = () =>
  location.pathname === GITHUB_CALLBACK_PATH &&
  (new URLSearchParams(location.search)
    .get('state')
    ?.startsWith(STATE_PREFIX) ??
    false);

/**
 * 콜백 페이지에서: 팝업으로 시작한 인가의 답이면 연 쪽에 넘기고 창을 닫는다.
 * 팝업의 답이었는지를 돌려준다(아니면 화면 이동으로 시작한 인가라 그 페이지가 마저 처리한다)
 */
export function relayPopupReturn(): boolean {
  if (!isPopupReturn()) return false;
  const query = new URLSearchParams(location.search);
  // 창이 닫히지 않아도(브라우저가 막음) code가 주소 · 방문 기록에 남지 않게 먼저 지운다.
  // state는 남겨 이 창이 팝업의 답이라는 판정(isPopupReturn, 세션 refresh 건너뛰기)이 그대로이게 한다
  const kept = new URLSearchParams(query);
  kept.delete('code');
  history.replaceState(null, '', `${location.pathname}?${kept}`);
  const channel = new BroadcastChannel(CHANNEL);
  channel.postMessage({
    state: query.get('state')!,
    code: query.get('code'),
    error: query.get('error'),
    setup: query.get('setup_action'),
  } satisfies Message);
  channel.close();
  window.close();
  return true;
}

/** 같은 출처의 다른 탭에 알린다(인가 code 같은 값은 싣지 않는다) */
export function postPopupNotice(notice: string) {
  const channel = new BroadcastChannel(CHANNEL);
  channel.postMessage({ notice } satisfies Notice);
  channel.close();
}

/** 다른 탭의 알림을 듣는다. 그만 듣는 함수를 준다 */
export function onPopupNotice(notice: string, handler: () => void) {
  const channel = new BroadcastChannel(CHANNEL);
  channel.onmessage = ({ data }: MessageEvent<Message | Notice>) => {
    if ('notice' in data && data.notice === notice) handler();
  };
  return () => channel.close();
}
