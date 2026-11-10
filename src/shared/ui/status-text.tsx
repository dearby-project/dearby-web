'use client';

import { useEffect, useRef } from 'react';
import { cn, Text } from '@dearby/design-system';

/**
 * 바뀌면 화면 읽기가 읽어 주는 안내 글. 알림 영역(role="status")은 글자가 바뀌기 전에 DOM에 있어야 읽히므로(loading-region과 같은 기준)
 * 화면에 안 보이는 알림 영역을 늘 그려 두고 그린 뒤에 글자를 채운다. 보이는 글은 같은 내용을 두 번 읽지 않게 화면 읽기에서 가린다.
 * 그래서 글이 없을 때도 이 부품은 그려 둔다(children에 null)
 */
export function StatusText({
  children,
  className,
}: {
  children: string | null;
  className?: string;
}) {
  const status = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (status.current) status.current.textContent = children ?? '';
  }, [children]);
  return (
    <>
      <p ref={status} role="status" className="sr-only" />
      {children && (
        <Text
          variant="caption"
          tone="muted"
          aria-hidden
          className={cn('px-1', className)}
        >
          {children}
        </Text>
      )}
    </>
  );
}
