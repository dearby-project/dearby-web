// 연결된 로그인(dearby-server docs/api/auth.md "내 계정")의 모양

/** 로그인 제공자(서버 경로의 {provider}, 소문자) */
export type IdentityProvider = 'apple' | 'google' | 'discord';

/** 연결된 외부 계정(GET /v1/identities/me의 items). 이름·이메일은 제공자가 준 최신 값이고 없으면 null */
export type Identity = {
  provider: IdentityProvider;
  email: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  linkedAt: string;
};
