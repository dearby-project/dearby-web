'use client';

import type { ComponentProps } from 'react';
import {
  DialogContent,
  SheetContent,
  SheetHeader,
} from '@dearby/design-system';
import { useMediaQuery } from '@/shared/lib';
import { LoginOptions } from './LoginOptions';

/**
 * 로그인 시트 내용(디자인 시스템 Sheet 뿌리 안에 둔다). 좁은 화면은 아래에서 올라오는 바텀시트(SheetContent),
 * 넓은 화면(768 이상)은 가운데 대화상자(DialogContent)다. 시안에 넓은 화면 로그인 화면이 없어 가운데 대화상자로 정했다.
 * Sheet와 Dialog는 같은 Radix Dialog 뿌리라 내용만 바꿔 끼우고, 두 모양 모두 머리(제목·닫기)와 내용이 같다.
 */
export function LoginSheet({
  onSignedIn,
  onCloseAutoFocus,
}: {
  onSignedIn: () => void;
  onCloseAutoFocus: ComponentProps<typeof SheetContent>['onCloseAutoFocus'];
}) {
  const wide = useMediaQuery('(min-width: 768px)');
  const content = (
    <>
      <SheetHeader title="로그인" />
      <LoginOptions onSignedIn={onSignedIn} />
    </>
  );
  return wide ? (
    <DialogContent
      showClose={false}
      aria-describedby={undefined}
      onCloseAutoFocus={onCloseAutoFocus}
      className="w-[400px] max-w-[calc(100vw-32px)] rounded-[24px] px-6 pb-6 pt-3"
    >
      {content}
    </DialogContent>
  ) : (
    <SheetContent
      aria-describedby={undefined}
      onCloseAutoFocus={onCloseAutoFocus}
    >
      {content}
    </SheetContent>
  );
}
