'use client';

import { Button } from '@dearby/design-system';

/**
 * 고치기 시트의 "변경 되돌리기"(plain) · "적용하기"(primary). 바꾼 게 있을 때만 그린다(#65).
 * 적용하기는 감싼 폼을 제출하고, 저장하는 동안 둘 다 누를 수 없다
 */
export function ChangeActions({
  pending,
  invalid = false,
  onRevert,
}: {
  pending: boolean;
  invalid?: boolean;
  onRevert: () => void;
}) {
  return (
    <div className="flex gap-2">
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
    </div>
  );
}
