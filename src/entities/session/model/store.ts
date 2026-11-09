import { create } from 'zustand';

/** 로그인 제공자(BFF /api/auth/login/{provider}, 서버 /v1/auth/{provider}) */
export type SignInProvider = 'google' | 'apple' | 'discord';

/** 로그인한 사용자(서버 TokenPair의 user). roles에 DELETED가 있으면 탈퇴한 계정이고, 복구와 연결 해제만 할 수 있다(서버 #22). */
export type SessionUser = { id: string; roles: string[] };

/**
 * BFF(/api/auth/*)가 주는 세션. refresh token은 httpOnly 쿠키에만 있고 여기 오지 않는다.
 * provider는 이 세션을 연 로그인 제공자다(BFF가 쿠키로 기억한다). 그 쿠키를 두기 전에 로그인했으면 null
 */
export type Session = {
  accessToken: string;
  user: SessionUser;
  provider: SignInProvider | null;
};

type SessionState = {
  /** loading: 첫 refresh 전 */
  status: 'loading' | 'signedIn' | 'signedOut';
  accessToken: string | null;
  user: SessionUser | null;
  provider: SignInProvider | null;
};

/** access token은 메모리에만 둔다. 새로고침하면 사라지고, 쿠키로 refresh해서 다시 받는다. */
export const useSession = create<SessionState>()(() => ({
  status: 'loading',
  accessToken: null,
  user: null,
  provider: null,
}));

export function setSession({ accessToken, user, provider }: Session) {
  useSession.setState({ status: 'signedIn', accessToken, user, provider });
}

export function clearSession() {
  useSession.setState({
    status: 'signedOut',
    accessToken: null,
    user: null,
    provider: null,
  });
}

export function isDeletedAccount(user: SessionUser | null) {
  return user?.roles.includes('DELETED') ?? false;
}
