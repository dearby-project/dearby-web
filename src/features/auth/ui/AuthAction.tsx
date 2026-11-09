'use client';

import { Button } from '@dearby/design-system';
import { signOut, useSession } from '@/entities/session';
import { openLogin } from '../model/login-modal';
import { SESSION_ACTION_ID } from './LoginModal';

/** 화면 머리의 로그인·로그아웃 버튼. 첫 refresh가 끝나기 전에는 그리지 않는다. */
export function AuthAction() {
  const status = useSession((state) => state.status);
  if (status === 'loading') return null;
  return status === 'signedIn' ? (
    <Button
      id={SESSION_ACTION_ID}
      variant="mint"
      size="sm"
      onClick={() => void signOut()}
    >
      로그아웃
    </Button>
  ) : (
    <Button id={SESSION_ACTION_ID} size="sm" onClick={() => openLogin()}>
      로그인
    </Button>
  );
}
