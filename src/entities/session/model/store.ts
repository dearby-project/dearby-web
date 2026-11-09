import { create } from 'zustand';

/** 로그인한 사용자(서버 TokenPair의 user). roles에 DELETED가 있으면 탈퇴한 계정이다(복구 흐름은 서버 #22 뒤에 붙인다). */
export type SessionUser = { id: string; roles: string[] };

/** BFF(/api/auth/*)가 주는 세션. refresh token은 httpOnly 쿠키에만 있고 여기 오지 않는다. */
export type Session = { accessToken: string; user: SessionUser };

type SessionState = {
  /** loading: 첫 refresh 전 */
  status: 'loading' | 'signedIn' | 'signedOut';
  accessToken: string | null;
  user: SessionUser | null;
};

/** access token은 메모리에만 둔다. 새로고침하면 사라지고, 쿠키로 refresh해서 다시 받는다. */
export const useSession = create<SessionState>()(() => ({
  status: 'loading',
  accessToken: null,
  user: null,
}));

export function setSession({ accessToken, user }: Session) {
  useSession.setState({ status: 'signedIn', accessToken, user });
}

export function clearSession() {
  useSession.setState({ status: 'signedOut', accessToken: null, user: null });
}

export function isDeletedAccount(user: SessionUser | null) {
  return user?.roles.includes('DELETED') ?? false;
}
