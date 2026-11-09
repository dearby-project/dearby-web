'use client';

import type { ComponentProps } from 'react';
import { AdaptiveSheetContent } from '@/shared/ui';
import { LoginOptions } from './LoginOptions';

/**
 * 로그인 시트 내용(디자인 시스템 Sheet 뿌리 안에 둔다). 좁은 화면은 바텀시트, 넓은 화면(768 이상)은 가운데 대화상자다.
 * 시안에 넓은 화면 로그인 화면이 없어 가운데 대화상자로 정했다.
 */
export function LoginSheet({
  onSignedIn,
  onCloseAutoFocus,
}: {
  onSignedIn: () => void;
  onCloseAutoFocus: ComponentProps<
    typeof AdaptiveSheetContent
  >['onCloseAutoFocus'];
}) {
  return (
    <AdaptiveSheetContent title="로그인" onCloseAutoFocus={onCloseAutoFocus}>
      <LoginOptions onSignedIn={onSignedIn} />
    </AdaptiveSheetContent>
  );
}
