'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { Button, Sheet } from '@dearby/design-system';
import { isProfileMissing, useMyProfile } from '@/entities/profile';
import { isDeletedAccount, useSession } from '@/entities/session';
import { AdaptiveSheetContent } from '@/shared/ui';
import {
  closeCreateProfile,
  openCreateProfile,
  PROFILE_REQUIRED,
  useOnboarding,
} from '../model/onboarding';
import { CreateProfileForm } from './CreateProfileForm';

// 로그인 시트가 닫힌 뒤 연다(디자인 시스템 시트·대화상자가 닫히는 데 150ms). 두 덮개가 겹쳐 깜빡이지 않게
const AFTER_LOGIN_SHEET = 300;

type SessionState = ReturnType<typeof useSession.getState>;
const isActive = ({ status, user }: SessionState) =>
  status === 'signedIn' && !isDeletedAccount(user);
const signedInNow = () => isActive(useSession.getState());

/**
 * 처음 로그인 모달(프로필 만들기, 반응형 시트): 프로필이 없으면 핸들·이름을 받는다. 앱 공급자에 한 번 둔다.
 * - 로그인 직후(어느 로그인 수단이든, signedOut → signedIn) 프로필이 없으면 로그인 시트가 닫힌 뒤 연다. 탈퇴 계정을 복구한 직후도 같다(#48)
 * - 프로필이 필요한 화면(PROFILE_REQUIRED)에 올 때마다 프로필이 없으면 연다. 새로 고침으로 로그인 상태를 되찾았을 때(loading → signedIn)는
 *   로그인 직후가 아니라서 이 화면들에서만 뜬다
 * - "나중에"나 바깥 누르기 · Esc(넓은 화면은 머리의 X)로 닫는다. 만들면 닫고 있던 화면 그대로다. 로그아웃하거나 탈퇴 계정이면 닫는다(탈퇴 안내는 로그인 시트가 한다)
 */
export function CreateProfileModal() {
  const pathname = usePathname();
  const required = PROFILE_REQUIRED.includes(pathname);
  const open = useOnboarding((state) => state.open);
  const checking = useOnboarding((state) => state.checkAfterSignIn);
  const signedIn = useSession(
    (state) => state.status === 'signedIn' && !isDeletedAccount(state.user),
  );
  const { data, error } = useMyProfile({ enabled: checking || required });
  const missing = isProfileMissing(error);
  const settled = data !== undefined || error !== null;

  useEffect(
    () =>
      useSession.subscribe((state, previous) => {
        // 새로 고침으로 되찾은 것(loading →)은 빼고, 로그아웃·탈퇴 계정에서 로그인한 상태가 되면
        if (
          previous.status !== 'loading' &&
          !isActive(previous) &&
          isActive(state)
        )
          useOnboarding.setState({ checkAfterSignIn: true });
      }),
    [],
  );

  useEffect(() => {
    if (!signedIn)
      useOnboarding.setState({ open: false, checkAfterSignIn: false });
  }, [signedIn]);

  // 로그인 직후: 확인이 끝나면 프로필이 있으면 그대로, 없으면 로그인 시트가 닫힐 틈을 두고 연다
  useEffect(() => {
    if (!checking || !settled) return;
    if (!missing) {
      useOnboarding.setState({ checkAfterSignIn: false });
      return;
    }
    const timer = setTimeout(
      () =>
        useOnboarding.setState({
          checkAfterSignIn: false,
          open: signedInNow(),
        }),
      AFTER_LOGIN_SHEET,
    );
    return () => clearTimeout(timer);
  }, [checking, settled, missing]);

  // 프로필이 필요한 화면에 올 때마다(주소가 바뀔 때) 연다. 로그인 직후 확인 중이면 그쪽이 연다
  useEffect(() => {
    if (required && missing && !checking) openCreateProfile();
  }, [pathname, required, missing, checking]);

  return (
    <Sheet open={open} onOpenChange={(next) => !next && closeCreateProfile()}>
      <AdaptiveSheetContent title="프로필 만들기">
        <CreateProfileForm onCreated={closeCreateProfile} />
        <Button
          type="button"
          variant="ghost"
          block
          className="mt-3"
          onClick={closeCreateProfile}
        >
          나중에
        </Button>
      </AdaptiveSheetContent>
    </Sheet>
  );
}
