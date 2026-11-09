import { useEffect, useRef } from 'react';

/**
 * 추가 시트에서 "다른 ○○ 고르기"로 종류 목록에 돌아오면 목록의 첫 줄로 초점을 옮긴다(#69 검토).
 * 누른 버튼이 입력 폼과 함께 사라져 초점이 시트 상자로 가지 않게 한다. 처음 열 때는 옮기지 않는다
 */
export function useBackFocus(listShown: boolean) {
  const listRef = useRef<HTMLDivElement>(null);
  const backed = useRef(false);
  useEffect(() => {
    if (!listShown || !backed.current) return;
    backed.current = false;
    listRef.current?.querySelector('button')?.focus();
  }, [listShown]);
  return {
    listRef,
    /** 되돌아가기 버튼에서 부른다 */
    markBack: () => {
      backed.current = true;
    },
  };
}
