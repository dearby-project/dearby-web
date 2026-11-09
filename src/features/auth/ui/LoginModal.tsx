'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Sheet } from '@dearby/design-system';
import { isDeletedAccount, useSession } from '@/entities/session';
import { useGoogleOneTap } from '../model/google';
import { closeLogin, openLogin, useLoginModal } from '../model/login-modal';
import { LoginSheet } from './LoginSheet';

/** 화면 머리 고정 자리의 로그인 버튼·설정 링크 id. 연 버튼이 없어졌을 때(로그인하면 설정 링크로 바뀐다) 포커스를 여기로 돌린다 */
export const SESSION_ACTION_ID = 'session-action';

/**
 * 화면에 하나 있는 로그인 시트. 로그인하면(탈퇴 계정 아님) 닫고, 명함·내 프로필을 눌러 열었으면 그곳으로 이어 간다.
 * 닫으면 연 버튼으로, 그 버튼이 없어졌으면 화면 머리 버튼으로 포커스를 돌린다.
 * 로그인하지 않았으면 홈에서, 그리고 시트를 열 때 구글 One Tap도 띄운다.
 * 새로 고침(첫 refresh)으로 탈퇴 계정 상태를 되찾으면 계정 복구 시트를 한 번 띄운다(#48). 첫 refresh는 페이지마다 한 번이라 닫으면 다시 띄우지 않는다.
 */
export function LoginModal() {
  const open = useLoginModal((state) => state.open);
  const signedIn = useSession(
    (state) => state.status === 'signedIn' && !isDeletedAccount(state.user),
  );
  const router = useRouter();
  const pathname = usePathname();
  useGoogleOneTap(pathname === '/' || open);

  useEffect(
    () =>
      useSession.subscribe((state, previous) => {
        if (previous.status === 'loading' && isDeletedAccount(state.user))
          openLogin();
      }),
    [],
  );

  useEffect(() => {
    if (!open || !signedIn) return;
    const { next } = useLoginModal.getState();
    closeLogin();
    if (next && next !== pathname) router.push(next);
  }, [open, signedIn, pathname, router]);

  const restoreFocus = (event: Event) => {
    event.preventDefault();
    const { returnFocus } = useLoginModal.getState();
    (returnFocus?.isConnected
      ? returnFocus
      : document.getElementById(SESSION_ACTION_ID)
    )?.focus();
  };

  return (
    <Sheet open={open} onOpenChange={(next) => !next && closeLogin()}>
      <LoginSheet onCloseAutoFocus={restoreFocus} />
    </Sheet>
  );
}
