'use client';

import { useEffect, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Button, Text } from '@dearby/design-system';
import { isDeletedAccount, useSession } from '@/entities/session';
import { needsSignIn } from '../config';
import { openLogin } from '../model/login-modal';

/**
 * 로그인해야 하는 화면(config의 SIGNED_IN_ONLY)을 막는다. 로그인하지 않았으면 내용 대신 로그인 버튼만 두고,
 * 그 화면 위에 로그인 시트를 띄운다(주소로 바로 열었을 때). 로그인하면 내용을 그린다.
 */
export function SignInGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const gated = needsSignIn(pathname);
  const status = useSession((state) => state.status);
  const allowed = useSession(
    (state) => state.status === 'signedIn' && !isDeletedAccount(state.user),
  );

  useEffect(() => {
    if (gated && status === 'signedOut') openLogin(pathname);
  }, [gated, status, pathname]);

  if (!gated || allowed) return children;
  if (status === 'loading') return null;
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
      <Text variant="body" tone="muted">
        로그인하면 볼 수 있어요
      </Text>
      <Button onClick={() => openLogin(pathname)}>로그인</Button>
    </div>
  );
}
