'use client';

import { useState } from 'react';
import { Button, Sheet, SheetTrigger } from '@dearby/design-system';
import { signOut, useSession } from '@/entities/session';
import { LoginSheet } from './LoginSheet';

/** 화면 머리의 로그인·로그아웃 버튼. 첫 refresh가 끝나기 전에는 그리지 않는다. */
export function AuthAction() {
  const status = useSession((state) => state.status);
  const [open, setOpen] = useState(false);
  if (status === 'loading') return null;
  // 로그인 직후 탈퇴 계정 안내를 이어 보여야 해서 상태가 바뀌어도 시트 뿌리는 그대로 둔다.
  // 로그인 버튼을 시트 트리거로 두어야 닫을 때 포커스가 그 버튼으로 돌아온다
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      {status === 'signedIn' ? (
        <Button variant="mint" size="sm" onClick={() => void signOut()}>로그아웃</Button>
      ) : (
        <SheetTrigger asChild>
          <Button size="sm">로그인</Button>
        </SheetTrigger>
      )}
      <LoginSheet onSignedIn={() => setOpen(false)} />
    </Sheet>
  );
}
