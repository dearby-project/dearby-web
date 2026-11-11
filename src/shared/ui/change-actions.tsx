'use client';

import { useRef } from 'react';
import { Button } from '@dearby/design-system';

/**
 * 고치기 시트 아래 줄(#65 · #69): 지울 수 있으면 왼쪽 끝에 정사각 휴지통(디자인 시스템 Button outline · icon-lg · trash, 빨강, 옆 CTA와 같은 높이,
 * #69 사용자 결정 "하단에 정사각형 크기의 버튼에 쓰레기통 아이콘이면 충분"), 바꾼 게 있을 때만 "변경 되돌리기"(plain) · "적용하기"(primary, 늘 오른쪽 끝).
 * 휴지통을 오른쪽으로 옮기려면 JSX 순서를 옮긴다(보이는 순서와 초점 순서를 같게). 휴지통은 확인 대화상자를 여는 쪽이 받는다.
 * 적용하기는 감싼 폼을 제출하고, 저장하는 동안 모두 누를 수 없다. 휴지통이 있는 시트에서는 되돌리면 두 버튼이 사라지므로 초점을 휴지통으로 옮긴다
 * (되돌리기가 폼을 새로 그리는 프로젝트 시트는 새 휴지통이 autoFocusRemove로 초점을 받는다).
 * 그릴 것이 없으면 아무것도 그리지 않는다
 */
export function ChangeActions({
  changed,
  pending,
  invalid = false,
  onRevert,
  remove,
  autoFocusRemove = false,
  submitLabel = '적용하기',
}: {
  changed: boolean;
  pending: boolean;
  invalid?: boolean;
  onRevert: () => void;
  /** 휴지통. label은 화면 읽기 이름("LinkedIn 지우기", 확인 대화상자 제목과 같은 말) */
  remove?: { label: string; onClick: () => void };
  /** 그려질 때 휴지통에 초점을 준다(되돌리기로 폼을 새로 그린 뒤) */
  autoFocusRemove?: boolean;
  /** 제출 버튼의 글자(기본 "적용하기") */
  submitLabel?: string;
}) {
  const trashRef = useRef<HTMLButtonElement>(null);
  if (!changed && !remove) return null;
  return (
    <div className="flex gap-2">
      {remove && (
        <Button
          type="button"
          variant="outline"
          size="icon-lg"
          icon="trash"
          ref={trashRef}
          autoFocus={autoFocusRemove}
          aria-label={remove.label}
          className="text-destructive"
          disabled={pending}
          onClick={remove.onClick}
        />
      )}
      {changed && (
        <>
          <Button
            type="button"
            variant="plain"
            size="lg"
            disabled={pending}
            onClick={() => {
              trashRef.current?.focus();
              onRevert();
            }}
          >
            변경 되돌리기
          </Button>
          <Button
            type="submit"
            size="lg"
            className="flex-1"
            disabled={invalid || pending}
          >
            {submitLabel}
          </Button>
        </>
      )}
    </div>
  );
}
