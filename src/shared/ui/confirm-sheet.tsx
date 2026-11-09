'use client';

import { Button, Sheet, Text } from '@dearby/design-system';
import { AdaptiveSheetContent } from './adaptive-sheet';

/**
 * 한 번 더 묻는 시트(좁으면 바텀시트, 넓으면 대화상자): 안내 한 줄과 확인 버튼 하나. 브라우저 confirm 대신 쓴다.
 * 그만두기는 머리의 닫기다. error는 확인한 일이 실패했을 때의 안내
 */
export function ConfirmSheet({
  open,
  onOpenChange,
  title,
  message,
  action,
  onConfirm,
  pending,
  error,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  message: string;
  action: string;
  onConfirm: () => void;
  pending?: boolean;
  error?: string;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <AdaptiveSheetContent title={title}>
        <div className="flex flex-col gap-4 pt-2">
          <Text variant="body">{message}</Text>
          {error && (
            <Text variant="caption" tone="destructive" role="alert">
              {error}
            </Text>
          )}
          <Button
            type="button"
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
