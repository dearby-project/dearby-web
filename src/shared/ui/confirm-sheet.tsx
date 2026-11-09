'use client';

import { Button, Sheet, Text } from '@dearby/design-system';
import { AdaptiveSheetContent } from './adaptive-sheet';

/**
 * 한 번 더 묻는 시트(좁으면 바텀시트, 넓으면 대화상자): 안내와 확인 버튼 하나. 브라우저 confirm 대신 쓴다. 안내의 \n은 줄을 바꾼다.
 * 그만두기는 바깥 누르기 · Esc이고 넓은 화면은 머리의 X도 있다(좁은 화면에는 보이는 취소가 없다, #69). error는 확인한 일이 실패했을 때의 안내.
 * 확인 버튼 색(variant)은 쓰는 쪽이 정한다(2026-11-09 사용자 결정, #42): 되돌릴 수 없는 동작(프로젝트 지우기·탈퇴)은 destructive-fill(빨강 채움),
 * 입력을 버리는 확인(저장하지 않고 닫기·연결)과 다시 넣을 수 있는 지우기는 destructive(빨강 글자), 되돌릴 수 있는 동작(로그아웃)은 default
 */
export function ConfirmSheet({
  open,
  onOpenChange,
  title,
  message,
  action,
  variant,
  onConfirm,
  pending,
  error,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  message: string;
  action: string;
  variant: 'default' | 'destructive' | 'destructive-fill';
  onConfirm: () => void;
  pending?: boolean;
  error?: string;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <AdaptiveSheetContent title={title}>
        <div className="flex flex-col gap-4 pt-2">
          <Text variant="body" className="whitespace-pre-line">
            {message}
          </Text>
          {error && (
            <Text variant="caption" tone="destructive" role="alert">
              {error}
            </Text>
          )}
          <Button
            type="button"
            variant={variant}
            size="lg"
            block
            disabled={pending}
            onClick={onConfirm}
          >
            {action}
          </Button>
        </div>
      </AdaptiveSheetContent>
    </Sheet>
  );
}
