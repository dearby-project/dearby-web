'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Sheet } from '@dearby/design-system';
import { useSession } from '@/entities/session';
import { useGoogleOneTap } from '../model/google';
import { closeLogin, useLoginModal } from '../model/login-modal';
import { LoginSheet } from './LoginSheet';

/** 화면 머리 고정 자리의 로그인 버튼·설정 링크 id. 연 버튼이 없어졌을 때(로그인하면 설정 링크로 바뀐다) 포커스를 여기로 돌린다 */
export const SESSION_ACTION_ID = 'session-action';

/**
 * 화면에 하나 있는 로그인 시트. 로그인하면 닫고, 명함·내 프로필을 눌러 열었으면 그곳으로 이어 간다.
 * 닫으면 연 버튼으로, 그 버튼이 없어졌으면 화면 머리 버튼으로 포커스를 돌린다.
 * 로그인하지 않았으면 홈에서, 그리고 시트를 열 때 구글 One Tap도 띄운다.
 * onInquiry를 주면 시트 아래에 문의하기 버튼을 두고, 누르면 로그인 시트를 닫고 이것을 부른다(문의 시트는 features/inquiry라
 * 위에서 이어 준다). 인자는 문의 시트를 닫을 때 초점을 돌려줄 요소를 찾는 함수(이 시트를 연 버튼, 없어졌으면 화면 머리 버튼)다.
 * 문의 시트로 넘어가는 동안은 이 시트가 닫히며 초점을 가져가지 않는다(문의 시트의 첫 입력 칸이 초점을 쥐고 있다)
 */
export function LoginModal({
  onInquiry,
}: {
  onInquiry?: (findReturnFocus: () => HTMLElement | null) => void;
}) {
  const open = useLoginModal((state) => state.open);
  const signedIn = useSession((state) => state.status === 'signedIn');
  const router = useRouter();
  const pathname = usePathname();
  useGoogleOneTap(pathname === '/' || open);

  useEffect(() => {
    if (!open || !signedIn) return;
    const { next } = useLoginModal.getState();
    closeLogin();
    if (next && next !== pathname) router.push(next);
  }, [open, signedIn, pathname, router]);

  const focusTarget = () => {
    const { returnFocus } = useLoginModal.getState();
    return returnFocus?.isConnected
      ? returnFocus
      : document.getElementById(SESSION_ACTION_ID);
  };
  const handingOver = useRef(false);
  const restoreFocus = (event: Event) => {
    event.preventDefault();
    if (handingOver.current) handingOver.current = false;
    else focusTarget()?.focus();
  };
  const askInquiry = () => {
    handingOver.current = true;
    closeLogin();
    onInquiry?.(focusTarget);
  };

  return (
    <Sheet open={open} onOpenChange={(next) => !next && closeLogin()}>
      <LoginSheet
        onCloseAutoFocus={restoreFocus}
        onInquiry={onInquiry && askInquiry}
      />
    </Sheet>
  );
}
