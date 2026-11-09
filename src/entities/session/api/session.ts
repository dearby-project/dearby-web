import { ApiError, apiFetch, apiPost } from '@/shared/api';
import {
  clearSession,
  isDeletedAccount,
  setSession,
  useSession,
  type Session,
  type SignInProvider,
} from '../model/store';

// 세션을 바꾸는 요청(refresh·로그인·로그아웃)은 같은 브라우저의 모든 탭에서 하나씩 돈다.
// refresh token은 쓸 때마다 바뀌어서, 두 요청이 같은 쿠키로 동시에 가면 늦은 쪽이 401을 받고 쿠키를 지운다.
async function exclusive<T>(task: () => Promise<T>): Promise<T> {
  return navigator.locks
    ? navigator.locks.request('dearby-session', task)
    : task();
}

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
 * 로그인했는지(탈퇴 계정은 아니다). 첫 refresh가 끝나기 전이면 끝날 때까지 기다린다.
 * 로그인해야 하는 화면으로 가기 전에 이것 하나로 판단한다.
 */
export function isSignedIn(): Promise<boolean> {
  const known = (state: ReturnType<typeof useSession.getState>) =>
    state.status === 'signedIn' && !isDeletedAccount(state.user);
  if (useSession.getState().status !== 'loading')
    return Promise.resolve(known(useSession.getState()));
  return new Promise((resolve) => {
    const unsubscribe = useSession.subscribe((state) => {
      if (state.status === 'loading') return;
      unsubscribe();
      resolve(known(state));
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

/** 탈퇴(DELETE /v1/users/me). 30일 안에 같은 계정으로 다시 로그인하면 복구할 수 있다. 서버가 refresh token을 모두 지우니 이어서 로그아웃한다 */
export function deleteAccount() {
  return authorizedFetch<void>('/v1/users/me', { method: 'DELETE' });
}

/**
 * 탈퇴 계정 복구(PATCH /v1/users/me). 토큰의 역할은 그대로라 이어서 refresh로 원래 역할의 토큰을 받는다.
 * refresh가 서버에 닿지 못해 아직 탈퇴 계정이면 던진다(다시 누르면 복구부터 다시 한다. 이미 복구했으면 서버가 그대로 200이다).
 * 409 RESTORE_PERIOD_EXPIRED(30일 지남)·NO_SIGN_IN_METHOD(연결이 모두 끊김)는 ApiError 그대로 던진다
 */
export async function restoreAccount() {
  await authorizedFetch<unknown>('/v1/users/me', {
    method: 'PATCH',
    body: { deleted: false },
  });
  await refreshSession();
  if (isDeletedAccount(useSession.getState().user))
    throw new Error('복구한 뒤 새 토큰을 받지 못했다');
}
