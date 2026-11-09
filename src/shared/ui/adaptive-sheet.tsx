'use client';

import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';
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
 * 닫히면 초점을 연 요소(연필 · 추가 줄 등)로 돌린다. Trigger 없이 열어 Radix가 돌아갈 곳을 모르기 때문이다. 연 요소는 내용이 열리며
 * 처음 그려질 때(OpenerCapture) 잡는다. 이 컴포넌트는 닫혀도 남는 시트가 있고, onOpenAutoFocus는 입력의 autoFocus가 먼저 초점을 가져가면
 * 불리지 않아 둘 다 쓸 수 없다. 연 요소가 사라졌으면(지움) 그대로 둔다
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
  const restoreFocus = (event: Event) => {
    const element = opener.current;
    if (!(element instanceof HTMLElement) || !element.isConnected) return;
    event.preventDefault();
    element.focus();
  };
  const content = (
    <>
      <OpenerCapture
        onCapture={(element) => {
          opener.current = element;
        }}
      />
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
      onCloseAutoFocus={onCloseAutoFocus ?? restoreFocus}
    >
      {content}
    </SheetContent>
  );
}

/** 내용이 열리며 처음 그려질 때의 초점 요소(연 요소)를 잡는다. 입력의 autoFocus는 그 뒤 커밋에서 초점을 가져간다 */
function OpenerCapture({
  onCapture,
}: {
  onCapture: (element: Element | null) => void;
}) {
  const [opener] = useState(() => document.activeElement);
  useEffect(() => onCapture(opener), [onCapture, opener]);
  return null;
}
