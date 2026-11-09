'use client';

import { useState, type ComponentProps } from 'react';
import { isDeletedAccount, useSession } from '@/entities/session';
import { AdaptiveSheetContent } from '@/shared/ui';
import { LoginOptions } from './LoginOptions';
import { RestoreOptions } from './RestoreOptions';

/**
 * 로그인 시트 내용(디자인 시스템 Sheet 뿌리 안에 둔다). 좁은 화면은 바텀시트, 넓은 화면(768 이상)은 가운데 대화상자다.
 * 시안에 넓은 화면 로그인 화면이 없어 가운데 대화상자로 정했다. 탈퇴한 계정으로 로그인했으면 같은 시트에서 복구할지 묻는다(시안에 없어 로그인 시트 모양을 따른다).
 * 로그인(복구 포함)하면 시트가 닫히는 동안 보던 내용을 그대로 둔다. 복구한 뒤 로그인 버튼이 잠깐 그려지며 애플 nonce를 받지 않게 한다
 */
export function LoginSheet({
  onCloseAutoFocus,
}: {
  onCloseAutoFocus: ComponentProps<
    typeof AdaptiveSheetContent
  >['onCloseAutoFocus'];
}) {
  // 로그인한 상태(탈퇴 계정 아님)면 null: 지금 내용을 바꾸지 않는다
  const wanted = useSession((state) =>
    isDeletedAccount(state.user)
      ? 'restore'
      : state.status === 'signedIn'
        ? null
        : 'login',
  );
  const [shown, setShown] = useState(wanted ?? 'login');
  if (wanted && wanted !== shown) setShown(wanted);
  const restore = shown === 'restore';
  return (
    <AdaptiveSheetContent
      title={restore ? '계정 복구' : '로그인'}
      onCloseAutoFocus={onCloseAutoFocus}
    >
      {restore ? <RestoreOptions /> : <LoginOptions />}
    </AdaptiveSheetContent>
  );
}
