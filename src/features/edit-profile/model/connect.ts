import { authorizedFetch, isSignedIn } from '@/entities/session';
import { ApiError, errorMessage } from '@/shared/api';
import { randomToken, sha256Base64Url } from '@/shared/lib';

// 프로필 수정의 외부 계정 연결(GitHub 소셜 링크, 디스코드 연락처). PKCE로 그 서비스의 인가 화면에 갔다가 콜백 페이지로 돌아온다.
// 떠나기 전에 verifier·state를 sessionStorage(그 탭에만 남는다)에 두고 콜백에서 한 번 꺼내 쓴다. 디스코드 로그인과 같은 짜임이다.

type Provider = {
  /** sessionStorage 키에 쓰는 이름 */
  key: string;
  /** 안내 문장에 쓰는 이름 */
  name: string;
  /** 공개 Client ID. 빌드할 때 화면 코드에 들어가고, 비어 있으면 연결 버튼을 숨긴다 */
  clientId: string;
  authorizeUrl: string;
  /** 제공자마다 다른 인가 주소 쿼리 */
  params: Record<string, string>;
  /** 돌아오는 이 웹의 주소. 서버 redirect URI 목록과 그 서비스의 앱 설정에 글자 그대로 등록한다(포트 포함) */
  callbackPath: string;
  /** 돌아온 code를 보내는 API */
  connectPath: `/v1/${string}`;
  /** 돌아온 주소에 발급자(iss)가 있으면 이 값이어야 한다 */
  issuer?: string;
  /** 409 code마다의 안내 */
  conflicts: Record<string, string>;
};

/** GitHub 소셜 링크(dearby-server docs/api/profile.md "GitHub 연결"). scope 없이 공개 정보(login·id)만 읽는다 */
export const GITHUB: Provider = {
  key: 'github',
  name: 'GitHub',
  clientId: process.env.NEXT_PUBLIC_GITHUB_CLIENT_ID ?? '',
  authorizeUrl: 'https://github.com/login/oauth/authorize',
  // GitHub에 로그인돼 있어도 연결할 계정을 고르게 한다(#19)
  params: { prompt: 'select_account' },
  callbackPath: '/auth/github/callback',
  connectPath: '/v1/social-links/github',
  conflicts: {
    SOCIAL_LINK_ALREADY_CONNECTED:
      '다른 GitHub 계정이 이미 연결돼 있어요. 끊은 뒤 다시 연결해 주세요',
  },
};

/**
 * 디스코드 연락처(docs/api/profile.md "연락처", auth.md "연결"): 로그인 수단으로 연결하면 그 사용자 이름이 연락처에 보인다.
 * 로그인과 같은 Client ID·scope·redirect URI를 쓴다(새 주소는 디스코드 포털과 서버에 따로 등록해야 해서)
 */
export const DISCORD: Provider = {
  key: 'discord',
  name: '디스코드',
  clientId: process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID ?? '',
  authorizeUrl: 'https://discord.com/oauth2/authorize',
  params: { response_type: 'code', scope: 'openid identify email' },
  callbackPath: '/auth/discord/callback',
  connectPath: '/v1/identities/discord',
  issuer: 'https://discord.com',
  conflicts: {
    IDENTITY_ALREADY_LINKED:
      '이 디스코드 계정은 다른 Dearby 계정에 연결돼 있어요',
    PROVIDER_ALREADY_LINKED: '다른 디스코드 계정이 이미 연결돼 있어요',
  },
};

/** 연결을 마치거나 실패 안내에서 돌아가는 화면 */
export const CONNECT_RETURN_PATH = '/profile/edit';

const pendingKey = (p: Provider) => `dearby-${p.key}-connect`;
// 서버가 그 연결을 꺼 두었다고(503 PROVIDER_DISABLED) 답한 탭에서는 버튼을 숨긴다
const disabledKey = (p: Provider) => `dearby-${p.key}-disabled`;
const redirectUri = (p: Provider) => location.origin + p.callbackPath;

/** returnTo: 연결을 마치거나 실패 안내에서 돌아갈 화면(연결을 시작한 화면) */
type Pending = { verifier: string; state: string; returnTo: string };

const readPending = (p: Provider): Pending | null => {
  try {
    return JSON.parse(sessionStorage.getItem(pendingKey(p)) ?? 'null');
  } catch {
    return null;
  }
};

/** 연결 버튼을 보일지. 브라우저에서만 부른다(내 프로필을 불러온 뒤에 그려지는 수정 폼 안) */
export const canConnect = (p: Provider) =>
  p.clientId !== '' && sessionStorage.getItem(disabledKey(p)) === null;

// 개발 모드의 Strict Mode가 효과를 두 번 돌려도 code를 한 번만 쓴다(같은 주소면 같은 결과)
const completions = new Map<string, Promise<ConnectResult>>();

/**
 * 돌아온 주소가 이 탭의 연결 요청에 대한 답인지(콜백 주소를 로그인과 함께 쓰는 디스코드가 가른다).
 * 이미 연결을 시작한 주소도 연결이다: 시작하며 요청 기록을 꺼내 쓰므로 효과를 두 번 돌리면 두 번째에는 기록이 없다
 */
export const isConnectReturn = (p: Provider) =>
  completions.has(location.href) ||
  readPending(p)?.state === new URLSearchParams(location.search).get('state');

/** 인가 화면으로 보낸다. 마치면 returnTo(기본 프로필 수정)로 돌아온다 */
export async function startConnect(
  p: Provider,
  returnTo = CONNECT_RETURN_PATH,
) {
  const verifier = randomToken();
  const state = randomToken(16);
  const params = {
    ...p.params,
    client_id: p.clientId,
    redirect_uri: redirectUri(p),
    state,
    code_challenge: await sha256Base64Url(verifier),
    code_challenge_method: 'S256',
  };
  sessionStorage.setItem(
    pendingKey(p),
    JSON.stringify({ verifier, state, returnTo } satisfies Pending),
  );
  // 디스코드 로그인과 같게 공백도 %20으로 인코딩한다
  const url = new URL(p.authorizeUrl);
  url.search = Object.entries(params)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&');
  location.assign(url);
}

export type ConnectResult = ({ ok: true } | { ok: false; message: string }) & {
  returnTo: string;
};

function failureMessage(p: Provider, error: unknown) {
  if (error instanceof ApiError) {
    if (error.code === 'PROVIDER_DISABLED') {
      sessionStorage.setItem(disabledKey(p), '1');
      return `지금은 ${p.name}를 연결할 수 없어요`;
    }
    if (error.code && p.conflicts[error.code]) return p.conflicts[error.code];
    // 인가 code가 틀렸거나 만료됨, verifier·주소가 인가 요청과 다름
    if (error.status === 401)
      return `${p.name} 연결을 확인하지 못했어요. 처음부터 다시 연결해 주세요`;
  }
  // 400(GitHub 기본 이메일 미인증 등)·502는 서버 안내를 그대로 보인다
  return errorMessage(error, '연결하지 못했어요. 다시 시도해 주세요');
}

async function complete(
  p: Provider,
  query: URLSearchParams,
): Promise<ConnectResult> {
  const pending = readPending(p);
  sessionStorage.removeItem(pendingKey(p));
  const returnTo = pending?.returnTo ?? CONNECT_RETURN_PATH;
  const fail = (message: string) => ({ ok: false, message, returnTo }) as const;
  const error = query.get('error');
  if (error === 'access_denied') return fail(`${p.name} 연결을 취소했어요`);
  const code = query.get('code');
  if (!pending || !code || error)
    return fail('연결하지 못했어요. 다시 시도해 주세요');
  const iss = query.get('iss');
  if (
    query.get('state') !== pending.state ||
    (p.issuer && iss && iss !== p.issuer)
  )
    return fail('연결 요청이 맞지 않아요. 다시 시도해 주세요');
  if (!(await isSignedIn())) return fail('로그인한 뒤 다시 연결해 주세요');
  try {
    // access token이 만료돼 401이면 authorizedFetch가 새로 받아 한 번 더 보낸다(그때는 서버가 그 서비스를 부르기 전이라 code가 남아 있다)
    await authorizedFetch(p.connectPath, {
      method: 'POST',
      body: {
        code,
        codeVerifier: pending.verifier,
        redirectUri: redirectUri(p),
      },
    });
    return { ok: true, returnTo };
  } catch (e) {
    return fail(failureMessage(p, e));
  }
}

/** 콜백 페이지에서 돌아온 주소의 code로 연결을 마친다. 새로 연결한 항목은 비공개로 시작한다 */
export function completeConnect(p: Provider): Promise<ConnectResult> {
  const key = location.href;
  let completion = completions.get(key);
  if (!completion) {
    completion = complete(p, new URLSearchParams(location.search));
    completions.set(key, completion);
  }
  return completion;
}

export const completeGitHubConnect = () => completeConnect(GITHUB);
export const completeDiscordConnect = () => completeConnect(DISCORD);
export const isDiscordConnectReturn = () => isConnectReturn(DISCORD);

/** 설정 › 계정의 디스코드 연결(로그인 수단 연결과 같다). 마치면 returnTo로 돌아온다 */
export const startDiscordConnect = (returnTo: string) =>
  startConnect(DISCORD, returnTo);
export const canConnectDiscord = () => canConnect(DISCORD);
