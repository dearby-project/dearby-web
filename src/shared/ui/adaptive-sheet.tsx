'use client';

import { useRef, type ComponentProps, type ReactNode } from 'react';
import {
  cn,
  DialogContent,
  SheetContent,
  SheetHeader,
} from '@dearby/design-system';
import { useMediaQuery } from '../lib';

/**
 * 시트 내용(디자인 시스템 Sheet 뿌리 안에 둔다). 좁은 화면(768 미만)은 아래에서 올라오는 바텀시트(SheetContent),
 * 넓은 화면은 가운데 대화상자(DialogContent)다. Sheet와 Dialog는 같은 Radix Dialog 뿌리라 내용만 바꿔 끼우고,
 * 두 모양 모두 머리(왼쪽 제목·오른쪽 닫기)와 내용이 같다.
 * size="large"는 긴 폼(프로젝트 만들기)용이다: 대화상자 폭을 480으로 넓히고, 내용이 화면보다 길면 머리 아래만 스크롤한다.
 * 닫히면 초점을 연 요소(연필 · 추가 줄 등)로 돌린다. Trigger 없이 열어 Radix가 돌아갈 곳을 모르기 때문이다. 연 요소는 열려 초점이 들어오기 직전
 * (onOpenAutoFocus)에 잡는다: 닫혀도 내용이 남아 있는 시트가 있어 처음 그릴 때 잡으면 안 된다. 연 요소가 사라졌으면(지움) 그대로 둔다
 */
export function AdaptiveSheetContent({
  title,
  size = 'default',
  onCloseAutoFocus,
  children,
}: {
  title: string;
  size?: 'default' | 'large';
  onCloseAutoFocus?: ComponentProps<typeof SheetContent>['onCloseAutoFocus'];
  children: ReactNode;
}) {
  const wide = useMediaQuery('(min-width: 768px)');
  const large = size === 'large';
  const opener = useRef<Element | null>(null);
  const rememberOpener = () => {
    opener.current = document.activeElement;
  };
  const restoreFocus = (event: Event) => {
    const element = opener.current;
    if (!(element instanceof HTMLElement) || !element.isConnected) return;
    event.preventDefault();
    element.focus();
  };
  const content = (
    <>
      <SheetHeader title={title} />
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
      onOpenAutoFocus={rememberOpener}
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
      onOpenAutoFocus={rememberOpener}
      onCloseAutoFocus={onCloseAutoFocus ?? restoreFocus}
    >
      {content}
    </SheetContent>
  );
}
