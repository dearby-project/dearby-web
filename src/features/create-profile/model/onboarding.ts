import { create } from 'zustand';

/**
 * 프로필이 필요한 화면(내 프로필·프로필 수정·QR · 연락처 · 내 명함, 직접 개설 /open 아래 모두: 여는 쪽이 프로필이다).
 * 여기에 오면 프로필이 없을 때 만들기 모달을 다시 띄운다.
 * 로그인해야 하는 화면(features/auth/config.ts의 SIGNED_IN_ONLY) 가운데 설정은 프로필 없이도 쓰므로(로그아웃·화면 모드 등) 넣지 않는다
 */
const PROFILE_REQUIRED = [
  '/profile',
  '/profile/edit',
  '/qr',
  '/contacts',
  '/cards',
];

export const needsProfile = (pathname: string) =>
  PROFILE_REQUIRED.includes(pathname) ||
  pathname === '/open' ||
  pathname.startsWith('/open/');

type OnboardingState = {
  /** 처음 로그인 모달(프로필 만들기)이 열려 있는지 */
  open: boolean;
  /** 방금 로그인해서(signedOut → signedIn) 프로필이 있는지 확인할 차례인지 */
  checkAfterSignIn: boolean;
};

/** 처음 로그인 모달은 화면에 하나다(CreateProfileModal). 로그인 직후·필요한 화면·내 프로필의 만들기 버튼이 연다 */
export const useOnboarding = create<OnboardingState>()(() => ({
  open: false,
  checkAfterSignIn: false,
}));

export const openCreateProfile = () => useOnboarding.setState({ open: true });

export const closeCreateProfile = () => useOnboarding.setState({ open: false });
