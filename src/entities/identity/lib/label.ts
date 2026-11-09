import type { IdentityProvider } from '../model/types';

/** 화면에 보이는 제공자 이름(각 회사가 쓰는 이름 그대로). 로그인 시트와 같은 순서다 */
export const PROVIDER_LABEL: Record<IdentityProvider, string> = {
  apple: 'Apple',
  google: 'Google',
  discord: 'Discord',
};
