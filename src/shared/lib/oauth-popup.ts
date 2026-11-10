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

type Message = { state: string; code: string | null; error: string | null };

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
    channel.onmessage = ({ data }: MessageEvent<Message>) => {
      if (data.state === state) finish(data.error ? null : data.code);
    };
    signal.addEventListener('abort', abort);
    if (signal.aborted) return abort();
    popup.location.href = url.href;
  });
}

/**
 * 콜백 페이지에서: 팝업으로 시작한 인가의 답이면 연 쪽에 넘기고 창을 닫는다.
 * 팝업의 답이었는지를 돌려준다(아니면 화면 이동으로 시작한 인가라 그 페이지가 마저 처리한다)
 */
export function relayPopupReturn(): boolean {
  const query = new URLSearchParams(location.search);
  const state = query.get('state');
  if (!state?.startsWith(STATE_PREFIX)) return false;
  const channel = new BroadcastChannel(CHANNEL);
  channel.postMessage({
    state,
    code: query.get('code'),
    error: query.get('error'),
  } satisfies Message);
  channel.close();
  window.close();
  return true;
}
