'use client';

import type { ComponentProps } from 'react';
import { Button } from '@dearby/design-system';
import { AdaptiveSheetContent } from '@/shared/ui';
import { LoginOptions } from './LoginOptions';

/**
 * 로그인 시트 내용(디자인 시스템 Sheet 뿌리 안에 둔다). 좁은 화면은 바텀시트, 넓은 화면(768 이상)은 가운데 대화상자다.
 * 시안에 넓은 화면 로그인 화면이 없어 가운데 대화상자로 정했다.
 */
export function LoginSheet({
  onCloseAutoFocus,
  onInquiry,
}: {
  onCloseAutoFocus: ComponentProps<
    typeof AdaptiveSheetContent
  >['onCloseAutoFocus'];
  onInquiry?: () => void;
}) {
  return (
    <AdaptiveSheetContent title="로그인" onCloseAutoFocus={onCloseAutoFocus}>
      <LoginOptions />
      {/* 로그인이 안 되는 사람이 닿을 길(#74). 로그인 중 표시(aria-busy)에 섞이지 않게 제공자 버튼 묶음 밖에 둔다 */}
      {onInquiry && (
        <Button
          type="button"
          variant="ghost"
          block
          className="mt-3"
          onClick={onInquiry}
        >
          로그인이 안 되나요? 문의하기
        </Button>
      )}
    </AdaptiveSheetContent>
  );
}
