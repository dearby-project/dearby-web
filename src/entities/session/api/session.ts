import { ApiError, apiFetch, apiPost } from '@/shared/api';
import {
  clearSession,
  setSession,
  useSession,
  type Session,
  type SignInProvider,
} from '../model/store';

// 세션을 바꾸는 요청(refresh·로그인·로그아웃)은 같은 브라우저의 모든 탭에서 하나씩 돈다.
// refresh token은 쓸 때마다 바뀌어서, 두 요청이 같은 쿠키로 동시에 가면 늦은 쪽이 401을 받고 쿠키를 지운다.
// 다만 잠금을 쥔 탭이 멈춰 있으면(iOS Safari는 뒤에 있는 탭을 얼린다) 잠금이 풀리지 않아 새 탭이 끝없이 기다린다:
// 로그인 상태를 되찾지 못해 로그인해야 그리는 화면(명함 교환 등)이 비어 보인다. 그래서 LOCK_WAIT_MS를 넘기면 잠금 없이 한다.
// 정상인 탭은 refresh를 1초 안에 끝내므로 이 시간까지 기다리게 하는 것은 멈춘 탭뿐이다
const LOCK_WAIT_MS = 5_000;

async function exclusive<T>(task: () => Promise<T>): Promise<T> {
  if (!navigator.locks) return task();
  const waiting = new AbortController();
  const timer = setTimeout(() => waiting.abort(), LOCK_WAIT_MS);
  try {
    return await navigator.locks.request(
      'dearby-session',
      { signal: waiting.signal },
      () => {
        // 잠금을 얻었으면 더 기다리는 것이 아니다(일하는 동안 끊지 않는다)
        clearTimeout(timer);
        return task();
      },
    );
  } catch (error) {
    // 잠금을 얻지 못하고 시간이 다 됐을 때만 잠금 없이 한다. 일(task)이 던진 오류는 그대로 올린다
    if (waiting.signal.aborted && isAbort(error)) return task();
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

const isAbort = (error: unknown) =>
  error instanceof DOMException && error.name === 'AbortError';

/**
 * 쿠키의 refresh token으로 새 access token을 받는다.
 * 401이면 로그아웃 상태로 두고(BFF가 쿠키도 지운다), 네트워크 오류·5xx면 쿠키와 지금 상태를 그대로 둔다.
 * stale을 주면 그 토큰이 아직 지금 토큰일 때만 받는다(기다리는 동안 다른 요청이 이미 새로 받았으면 그것을 쓴다).
 */
export function refreshSession(stale?: string | null) {
  return exclusive(async () => {
    if (stale !== undefined && useSession.getState().accessToken !== stale)
      return;
    try {
      setSession(await apiPost<Session>('/api/auth/refresh'));
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) clearSession();
      else if (useSession.getState().status === 'loading')
        useSession.setState({ status: 'signedOut' });
    }
  });
}

/**
 * 로그인했는지. 첫 refresh가 끝나기 전이면 끝날 때까지 기다린다.
 * 로그인해야 하는 화면으로 가기 전에 이것 하나로 판단한다.
 */
export function isSignedIn(): Promise<boolean> {
  if (useSession.getState().status !== 'loading')
    return Promise.resolve(useSession.getState().status === 'signedIn');
  return new Promise((resolve) => {
    const unsubscribe = useSession.subscribe((state) => {
      if (state.status === 'loading') return;
      unsubscribe();
      resolve(state.status === 'signedIn');
    });
  });
}

/**
 * 로그인해야 하는 API를 access token을 붙여 부른다. body가 있으면 JSON으로 보낸다.
 * access token은 1분이라 401이면 refresh한 뒤 한 번만 다시 보낸다. refresh도 401이면 로그아웃 상태가 되고 처음 오류를 던진다.
 */
export async function authorizedFetch<T>(
  path: `/v1/${string}`,
  { method = 'GET', body }: { method?: string; body?: unknown } = {},
): Promise<T> {
  const send = (token: string | null) =>
    apiFetch<T>(path, {
      method,
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  const token = useSession.getState().accessToken;
  try {
    return await send(token);
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 401)) throw error;
    await refreshSession(token);
    const renewed = useSession.getState().accessToken;
    if (!renewed || renewed === token) throw error;
    return send(renewed);
  }
}

/**
 * 로그인했으면 access token을 붙여 GET하고 응답을 그대로 돌려준다(JSON이 아닌 파일을 받을 때). 로그인하지 않았으면 토큰 없이 부른다.
 * 401이면 authorizedFetch처럼 refresh한 뒤 한 번만 다시 보낸다. 실패 응답도 그대로 돌려주니 부르는 쪽이 status를 본다
 */
export async function authorizedResponse(
  path: `/v1/${string}`,
): Promise<Response> {
  const send = (token: string | null) =>
    fetch(path, {
      headers: {
        'Accept-Language': 'ko',
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    });
  const token = useSession.getState().accessToken;
  const response = await send(token);
  if (response.status !== 401 || !token) return response;
  await refreshSession(token);
  const renewed = useSession.getState().accessToken;
  return renewed && renewed !== token ? send(renewed) : response;
}

/** 제공자 증표를 BFF로 보내 로그인한다. 실패하면 ApiError를 그대로 던진다. */
export async function signIn(
  provider: SignInProvider,
  credential: object,
): Promise<Session> {
  const session = await exclusive(() =>
    apiPost<Session>(`/api/auth/login/${provider}`, credential),
  );
  setSession(session);
  return session;
}

/** 서버의 refresh token을 무효로 하고 쿠키를 지운다. 서버에 닿지 못해도 이 브라우저에서는 로그아웃한다. */
export async function signOut() {
  await exclusive(() => apiPost<void>('/api/auth/logout')).catch(
    () => undefined,
  );
  clearSession();
}

/** 탈퇴(DELETE /v1/users/me). 되돌릴 수 없다. 서버가 로그인 연결을 모두 끊고 refresh token을 모두 지우니 이어서 로그아웃한다 */
export function deleteAccount() {
  return authorizedFetch<void>('/v1/users/me', { method: 'DELETE' });
}
