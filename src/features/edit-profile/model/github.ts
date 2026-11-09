import { authorizedFetch, isSignedIn } from '@/entities/session';
import { ApiError, errorMessage } from '@/shared/api';
import { randomToken, sha256Base64Url } from '@/shared/lib';

// GitHub 연결(PKCE, dearby-server docs/api/profile.md "GitHub 연결"): GitHub 인가 화면으로 떠났다가 콜백 페이지로 돌아온다.
// 떠나기 전에 verifier·state를 sessionStorage(그 탭에만 남는다)에 두고 콜백에서 한 번 꺼내 쓴다. 디스코드 로그인과 같은 짜임이다.

/** GitHub OAuth 앱 Client ID(공개 값). 빌드할 때 화면 코드에 들어가고, 비어 있으면 연결 버튼을 숨긴다 */
const GITHUB_CLIENT_ID = process.env.NEXT_PUBLIC_GITHUB_CLIENT_ID ?? '';

/** GitHub가 돌려보내는 이 웹의 주소. 서버 GITHUB_REDIRECT_URIS와 OAuth 앱 콜백 주소에 글자 그대로 등록한다(포트 포함) */
const CALLBACK_PATH = '/auth/github/callback';

/** 연결을 마치거나 실패 안내에서 돌아가는 화면 */
export const GITHUB_RETURN_PATH = '/profile/edit';

const PENDING_KEY = 'dearby-github-connect';
// 서버가 GitHub 연결을 꺼 두었다고(503 PROVIDER_DISABLED) 답한 탭에서는 버튼을 숨긴다
const DISABLED_KEY = 'dearby-github-disabled';

const redirectUri = () => location.origin + CALLBACK_PATH;

/** 연결 버튼을 보일지. 브라우저에서만 부른다(내 프로필을 불러온 뒤에 그려지는 수정 폼 안) */
export const canConnectGitHub = () =>
  GITHUB_CLIENT_ID !== '' && sessionStorage.getItem(DISABLED_KEY) === null;

/**
 * GitHub 인가 화면으로 보낸다(흐름 1·2단계). scope는 넣지 않는다: 공개 정보(login·id)만 읽는다.
 * GitHub에 로그인돼 있어도 계정 선택 화면을 띄워 연결할 계정을 고르게 한다(prompt=select_account, #19)
 */
export async function startGitHubConnect() {
  const verifier = randomToken();
  const state = randomToken(16);
  const query = new URLSearchParams({
    client_id: GITHUB_CLIENT_ID,
    redirect_uri: redirectUri(),
    state,
    code_challenge: await sha256Base64Url(verifier),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });
  sessionStorage.setItem(PENDING_KEY, JSON.stringify({ verifier, state }));
  location.assign(`https://github.com/login/oauth/authorize?${query}`);
}

export type GitHubConnectResult = { ok: true } | { ok: false; message: string };

function failureMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.code === 'PROVIDER_DISABLED') {
      sessionStorage.setItem(DISABLED_KEY, '1');
      return '지금은 GitHub를 연결할 수 없어요';
    }
    if (error.code === 'SOCIAL_LINK_ALREADY_CONNECTED')
      return '다른 GitHub 계정이 이미 연결돼 있어요. 끊은 뒤 다시 연결해 주세요';
    // 인가 code가 틀렸거나 만료됨(10분), verifier·주소가 인가 요청과 다름
    if (error.status === 401)
      return 'GitHub 연결을 확인하지 못했어요. 처음부터 다시 연결해 주세요';
  }
  // 400(GitHub 기본 이메일 미인증 등)·502는 서버 안내를 그대로 보인다
  return errorMessage(error, '연결하지 못했어요. 다시 시도해 주세요');
}

async function complete(query: URLSearchParams): Promise<GitHubConnectResult> {
  const raw = sessionStorage.getItem(PENDING_KEY);
  sessionStorage.removeItem(PENDING_KEY);
  const fail = (message: string) => ({ ok: false, message }) as const;
  const error = query.get('error');
  if (error === 'access_denied') return fail('GitHub 연결을 취소했어요');
  const code = query.get('code');
  if (!raw || !code || error)
    return fail('연결하지 못했어요. 다시 시도해 주세요');
  const pending = JSON.parse(raw) as { verifier: string; state: string };
  // 보낸 state와 같은지 확인한다(3단계)
  if (query.get('state') !== pending.state)
    return fail('연결 요청이 맞지 않아요. 다시 시도해 주세요');
  if (!(await isSignedIn())) return fail('로그인한 뒤 다시 연결해 주세요');
  try {
    // access token이 만료돼 401이면 authorizedFetch가 새로 받아 한 번 더 보낸다(그때는 서버가 GitHub를 부르기 전이라 code가 남아 있다)
    await authorizedFetch('/v1/social-links/github', {
      method: 'POST',
      body: {
        code,
        codeVerifier: pending.verifier,
        redirectUri: redirectUri(),
      },
    });
    return { ok: true };
  } catch (e) {
    return fail(failureMessage(e));
  }
}

// 개발 모드의 Strict Mode가 효과를 두 번 돌려도 code를 한 번만 쓴다(같은 주소면 같은 결과)
const completions = new Map<string, Promise<GitHubConnectResult>>();

/** 콜백 페이지에서 돌아온 주소의 code로 연결을 마친다(4·5단계). 새로 연결한 GitHub는 비공개로 시작한다 */
export function completeGitHubConnect(): Promise<GitHubConnectResult> {
  const key = location.href;
  let completion = completions.get(key);
  if (!completion) {
    completion = complete(new URLSearchParams(location.search));
    completions.set(key, completion);
  }
  return completion;
}
