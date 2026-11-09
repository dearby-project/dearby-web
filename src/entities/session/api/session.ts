import { ApiError, apiPost } from '@/shared/api';
import {
  clearSession,
  isDeletedAccount,
  setSession,
  useSession,
  type Session,
} from '../model/store';

/** 로그인 교환을 받는 BFF 경로의 제공자 이름(서버 /v1/auth/{provider}) */
export type SignInProvider = 'google' | 'apple' | 'discord';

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
 */
export function refreshSession() {
  return exclusive(async () => {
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
