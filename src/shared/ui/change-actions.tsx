'use client';

import { Button, cn } from '@dearby/design-system';

/** 휴지통 자리. 왼쪽 끝(#69 사용자 결정 "하단에 정사각형 크기의 버튼에 쓰레기통 아이콘이면 충분"), 오른쪽으로 옮기려면 'order-last'로 바꾼다 */
const TRASH_SIDE = 'order-first';

/**
 * 고치기 시트 아래 줄(#65 · #69): 지울 수 있으면 정사각 휴지통(디자인 시스템 Button outline · icon-lg · trash, 빨강, 옆 CTA와 같은 높이),
 * 바꾼 게 있을 때만 "변경 되돌리기"(plain) · "적용하기"(primary, 늘 오른쪽 끝). 휴지통은 확인 시트를 여는 쪽이 받는다.
 * 적용하기는 감싼 폼을 제출하고, 저장하는 동안 모두 누를 수 없다. 그릴 것이 없으면 아무것도 그리지 않는다
 */
export function ChangeActions({
  changed,
  pending,
  invalid = false,
  onRevert,
  remove,
}: {
  changed: boolean;
  pending: boolean;
  invalid?: boolean;
  onRevert: () => void;
  /** 휴지통. label은 화면 읽기 이름("LinkedIn 삭제") */
  remove?: { label: string; onClick: () => void };
}) {
  if (!changed && !remove) return null;
  return (
    <div className="flex gap-2">
      {remove && (
        <Button
          type="button"
          variant="outline"
          size="icon-lg"
          icon="trash"
          aria-label={remove.label}
          className={cn('text-destructive', TRASH_SIDE)}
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
            onClick={onRevert}
          >
            변경 되돌리기
          </Button>
          <Button
            type="submit"
            size="lg"
            className="flex-1"
            disabled={invalid || pending}
          >
            적용하기
          </Button>
        </>
      )}
    </div>
  );
}
