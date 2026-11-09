import { isDeletedAccount, signIn } from '@/entities/session';
import { apiPost } from '@/shared/api';
import { DISCORD_CALLBACK_PATH, DISCORD_CLIENT_ID } from '../config';
import { randomToken, sha256Base64Url } from '../lib/pkce';
import { signInErrorMessage } from './errors';

// 제공자 화면으로 이동했다가 콜백 페이지로 돌아오는 로그인(디스코드 PKCE, 애플 웹 방식).
// 떠나기 전에 verifier와 돌아갈 화면을 sessionStorage(이 탭에만 남는다)에 두고, 콜백에서 한 번 꺼내 쓴다.

export type RedirectProvider = 'discord' | 'apple';

type Pending = { provider: RedirectProvider; verifier: string; state?: string; returnTo: string };

const PENDING_KEY = 'dearby-sign-in';

function savePending(pending: Pending) {
  sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending));
}

function takePending(provider: RedirectProvider): Pending | null {
  const raw = sessionStorage.getItem(PENDING_KEY);
  sessionStorage.removeItem(PENDING_KEY);
  try {
    const pending = raw ? (JSON.parse(raw) as Pending) : null;
    return pending?.provider === provider ? pending : null;
  } catch {
    return null;
  }
}

/** 지금 화면 주소(돌아올 곳) */
const currentPath = () => location.pathname + location.search;
/** 같은 사이트 안 경로만 돌아갈 곳으로 받는다 */
const safePath = (path: string | undefined) => (path?.startsWith('/') && !path.startsWith('//') ? path : '/');

export const discordRedirectUri = () => location.origin + DISCORD_CALLBACK_PATH;

/** 디스코드 인가 화면으로 보낸다(docs/api/auth.md "디스코드" 1·2단계) */
export async function startDiscordSignIn() {
  const verifier = randomToken();
  const state = randomToken(16);
  const params = {
    response_type: 'code',
    client_id: DISCORD_CLIENT_ID,
    scope: 'openid identify email',
    redirect_uri: discordRedirectUri(),
    state,
    code_challenge: await sha256Base64Url(verifier),
    code_challenge_method: 'S256',
  };
  savePending({ provider: 'discord', verifier, state, returnTo: currentPath() });
  const query = Object.entries(params).map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join('&');
  location.assign(`https://discord.com/oauth2/authorize?${query}`);
}

/** 서버에서 애플 인가 주소를 받아 애플 화면으로 보낸다(웹 방식 1·2단계). 서버가 꺼져 있으면 ApiError(503)를 던진다. */
export async function startAppleSignIn() {
  const verifier = randomToken();
  const { authorizeUrl } = await apiPost<{ authorizeUrl: string }>('/v1/auth/apple-web/start', {
    verifierHash: await sha256Base64Url(verifier),
  });
  savePending({ provider: 'apple', verifier, returnTo: currentPath() });
  location.assign(authorizeUrl);
}

export type RedirectResult =
  | { ok: true; returnTo: string; deleted: boolean }
  | { ok: false; returnTo: string; message: string };

async function complete(provider: RedirectProvider, query: URLSearchParams): Promise<RedirectResult> {
  const pending = takePending(provider);
  const returnTo = safePath(pending?.returnTo);
  const fail = (message: string): RedirectResult => ({ ok: false, returnTo, message });
  const error = query.get('error');
  if (error === 'access_denied' || error === 'cancelled') return fail('로그인을 취소했어요');
  const code = query.get('code');
  if (!pending || !code || error) return fail('로그인하지 못했어요. 다시 시도해 주세요');

  try {
    if (provider === 'discord') {
      // 보낸 state와 같은지, 발급자가 디스코드인지(있을 때) 확인한다(3단계)
      const iss = query.get('iss');
      if (query.get('state') !== pending.state || (iss && iss !== 'https://discord.com')) {
        return fail('로그인 요청이 맞지 않아요. 다시 시도해 주세요');
      }
      const session = await signIn('discord', { code, codeVerifier: pending.verifier, redirectUri: discordRedirectUri() });
      return { ok: true, returnTo, deleted: isDeletedAccount(session.user) };
    }
    const session = await signIn('apple-web', { code, verifier: pending.verifier });
    return { ok: true, returnTo, deleted: isDeletedAccount(session.user) };
  } catch (e) {
    return fail(signInErrorMessage(e));
  }
}

// 개발 모드의 Strict Mode가 효과를 두 번 돌려도 code를 한 번만 쓴다(같은 주소면 같은 결과)
const completions = new Map<string, Promise<RedirectResult>>();

/** 콜백 페이지에서 돌아온 주소의 code로 로그인을 마친다(디스코드 3·4단계, 애플 웹 방식 4단계). */
export function completeRedirectSignIn(provider: RedirectProvider): Promise<RedirectResult> {
  const key = location.href;
  let completion = completions.get(key);
  if (!completion) {
    completion = complete(provider, new URLSearchParams(location.search));
    completions.set(key, completion);
  }
  return completion;
}
