'use client';

import { useEffect, useRef, useState } from 'react';

type Captured = {
  opener: Element | null;
  scope: Element | null;
  sheet: Element | null;
};

/**
 * 시트 · 대화상자가 닫히면 초점을 연 요소(연필 · 추가 줄 · 휴지통 등)로 돌린다. Trigger 없이 열어 Radix가 돌아갈 곳을 모르기 때문이다.
 * 돌려받은 capture를 내용(Content) 안에 그리고 restoreFocus를 onCloseAutoFocus에 넘긴다. 연 요소는 내용이 열리며 처음 그려질 때 잡는다.
 * 닫혀도 남는 시트가 있고, onOpenAutoFocus는 입력의 autoFocus가 먼저 초점을 가져가면 불리지 않아 둘 다 쓸 수 없다.
 * 연 요소가 사라졌거나 누를 수 없으면(지움, 마지막 종류를 넣어 추가 줄이 빠짐, 지우는 동안의 휴지통)
 * 연 때의 묶음(fieldset · section)에서 data-sheet-skip(빼기 · 해제 · 연결하기)이 아닌 마지막 버튼, 시트 안에서 열었으면 바깥 시트 상자,
 * 그다음 묶음의 마지막 버튼(초점을 두는 것은 누르는 것이 아니다) 순으로 고르고, 모두 없으면 그대로 둔다
 */
export function useOpenerFocus() {
  const captured = useRef<Captured>({ opener: null, scope: null, sheet: null });
  const restoreFocus = (event: Event) => {
    const { opener, scope, sheet } = captured.current;
    const buttons = scope?.isConnected
      ? Array.from(scope.querySelectorAll('button'))
      : [];
    const target =
      opener?.isConnected && !opener.matches(':disabled')
        ? opener
        : (buttons.findLast(
            (button) => !button.hasAttribute('data-sheet-skip'),
          ) ??
          (sheet?.isConnected ? sheet : null) ??
          buttons.at(-1) ??
          null);
    if (!(target instanceof HTMLElement)) return;
    event.preventDefault();
    target.focus();
  };
  const capture = (
    <OpenerCapture
      onCapture={(next) => {
        captured.current = next;
      }}
    />
  );
  return { capture, restoreFocus };
}

/**
 * 내용이 열리며 처음 그려질 때의 초점 요소(연 요소)와 그 묶음을 잡는다. 입력의 autoFocus는 그 뒤 커밋에서 초점을 가져간다.
 * 묶음 · 그 요소를 품은 시트(시트 안 시트)도 이때 함께 잡는다: 저장 뒤 다시 그릴 때는 연 요소가 이미 떨어져 나가 찾을 수 없다
 */
function OpenerCapture({
  onCapture,
}: {
  onCapture: (captured: Captured) => void;
}) {
  const [captured] = useState<Captured>(() => {
    const opener = document.activeElement;
    return {
      opener,
      scope: opener?.closest('fieldset, section') ?? null,
      sheet: opener?.closest('[role=dialog]') ?? null,
    };
  });
  useEffect(() => onCapture(captured), [onCapture, captured]);
  return null;
}
