import type { ComponentProps } from 'react';
import Link from 'next/link';
import { cn, toggleVariants } from '@dearby/design-system';

/**
 * 조건 칩: 주소로 가는 링크라 Link이고 모양은 디자인 시스템의 필터 칩(Toggle chip)이다. 고른 칩은 민트 면 + 청록 테두리이고
 * 화면 읽기에는 aria-current로 알린다. 높이 40에 누르는 자리는 44까지 넓힌다(touch-target)
 */
export function ChipLink({
  on,
  className,
  ...props
}: ComponentProps<typeof Link> & { on?: boolean }) {
  return (
    <Link
      data-state={on ? 'on' : 'off'}
      aria-current={on ? 'true' : undefined}
      className={cn(toggleVariants({ variant: 'chip' }), className)}
      {...props}
    />
  );
}
