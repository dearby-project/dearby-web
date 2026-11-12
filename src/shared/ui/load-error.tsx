'use client';

import { Button, Text } from '@dearby/design-system';

/** 불러오지 못했을 때 안내 한 줄과 다시 시도 버튼. center면 가운데 정렬(홈의 홀로 놓이는 줄, #194) */
export function LoadError({
  message,
  onRetry,
  center,
}: {
  message: string;
  onRetry: () => void;
  center?: boolean;
}) {
  return (
    <div
      className={`flex flex-col gap-3 py-6 ${center ? 'items-center text-center' : 'items-start'}`}
    >
      <Text variant="body" role="alert">
        {message}
      </Text>
      <Button variant="mint" size="sm" onClick={onRetry}>
        다시 시도
      </Button>
    </div>
  );
}
