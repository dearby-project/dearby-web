'use client';

import { type ComponentProps, type ReactNode } from 'react';
import {
  Button,
  cn,
  DialogContent,
  SheetContent,
  SheetHeader,
} from '@dearby/design-system';
import { useMediaQuery, WIDE_QUERY } from '../lib';
import { useOpenerFocus } from './opener-focus';

/** reCAPTCHA가 붙이는 iframe(이미지 확인)과 배지 */
const RECAPTCHA = 'iframe[src*="recaptcha"], .grecaptcha-badge';

/**
 * 시트 내용(디자인 시스템 Sheet 뿌리 안에 둔다). 좁은 화면(768 미만)은 아래에서 올라오는 바텀시트(SheetContent),
 * 넓은 화면은 가운데 대화상자(DialogContent)다. Sheet와 Dialog는 같은 Radix Dialog 뿌리라 내용만 바꿔 끼우고,
 * 머리는 디자인 시스템 SheetHeader다(#69): 바텀시트는 보이는 닫기 없이(바깥 누르기 · Esc, 키보드 초점이 오면 "닫기" 글자가 보인다),
 * 대화상자는 오른쪽 X 닫기. 내용은 두 모양이 같다.
 * back을 주면 머리 왼쪽에 뒤로 가기 버튼이 붙는다(한 시트 안에서 보기를 바꾸는 고르기 화면이 앞 보기로 돌아간다).
 * size="large"는 긴 폼(프로젝트 만들기)용이다: 대화상자 폭을 480으로 넓히고, 내용이 화면보다 길면 머리 아래만 스크롤한다.
 * 닫히면 초점을 연 요소로 돌린다(useOpenerFocus)
 */
export function AdaptiveSheetContent({
  title,
  size = 'default',
  back,
  onCloseAutoFocus,
  children,
}: {
  title: string;
  size?: 'default' | 'large';
  back?: () => void;
  onCloseAutoFocus?: ComponentProps<typeof SheetContent>['onCloseAutoFocus'];
  children: ReactNode;
}) {
  const wide = useMediaQuery(WIDE_QUERY);
  const large = size === 'large';
  const { capture, restoreFocus } = useOpenerFocus();
  // 문자 인증의 reCAPTCHA 이미지 확인은 body 아래에 따로 붙는 iframe이라 시트에는 바깥이다: 거기를 누르거나 초점이 가도 시트를 닫지 않는다
  const keepOpen = (event: Event) => {
    if (event.target instanceof Element && event.target.closest(RECAPTCHA))
      event.preventDefault();
  };
  const content = (
    <>
      {capture}
      {back ? (
        <div className="flex items-center">
          <Button
            type="button"
            variant="plain"
            size="icon-sm"
            icon="back"
            aria-label="뒤로"
            className="-ml-2.5"
            onClick={back}
          />
          <SheetHeader title={title} className="min-w-0 flex-1" />
        </div>
      ) : (
        <SheetHeader title={title} />
      )}
      {large ? (
        // 스크롤 영역을 시트 좌우 여백까지 넓혀 입력 칸의 초점 테두리가 잘리지 않게 한다
        <div
          className={cn(
            'min-h-0 overflow-y-auto',
            wide ? '-mx-6 px-6' : '-mx-5 px-5',
          )}
        >
          {children}
        </div>
      ) : (
        children
      )}
    </>
  );
  return wide ? (
    <DialogContent
      showClose={false}
      aria-describedby={undefined}
      onInteractOutside={keepOpen}
      onCloseAutoFocus={onCloseAutoFocus ?? restoreFocus}
      className={cn(
        'max-w-[calc(100vw-32px)] rounded-[24px] px-6 pb-6 pt-3',
        large ? 'w-[480px]' : 'w-[400px]',
      )}
    >
      {content}
    </DialogContent>
  ) : (
    <SheetContent
      aria-describedby={undefined}
      onInteractOutside={keepOpen}
      onCloseAutoFocus={onCloseAutoFocus ?? restoreFocus}
    >
      {content}
    </SheetContent>
  );
}
