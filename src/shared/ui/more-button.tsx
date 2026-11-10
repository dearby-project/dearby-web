'use client';

import { Button, Text } from '@dearby/design-system';

/**
 * "더 보기" 버튼(쪽을 이어 받는 목록): 받는 동안은 "불러오는 중", 이어 받기가 실패하면 안내 한 줄과 "다시 불러오기".
 * disabled로 하면 누른 순간 초점을 잃어 aria-disabled로 막는다
 */
export function MoreButton({
  label,
  failedMessage,
  fetching,
  failed,
  onMore,
}: {
  label: string;
  failedMessage: string;
  fetching: boolean;
  failed: boolean;
  onMore: () => void;
}) {
  return (
    <>
      {failed && (
        <Text as="p" variant="caption" tone="muted" role="alert">
          {failedMessage}
        </Text>
      )}
      <Button
        type="button"
        variant="mint"
        size="sm"
        className="mt-3"
        aria-disabled={fetching || undefined}
        aria-busy={fetching || undefined}
        onClick={() => {
          if (!fetching) onMore();
        }}
      >
        {fetching ? '불러오는 중' : failed ? '다시 불러오기' : label}
      </Button>
    </>
  );
}
