'use client';

import type { ComponentProps } from 'react';
import { Button, cn, Text } from '@dearby/design-system';

// 로그인 시트의 제공자 버튼(features/auth LoginOptions)과 같은 부품 · 크기다: 디자인 시스템 Button, 높이 40 캡슐, 같은 폭, 로고 18
const capsule = 'h-10 w-full rounded-full px-4 [&_svg]:size-[18px]';
// GitHub 지침이 허락하는 흑백(디자인 시스템 "서비스 로고"): 라이트는 검정 바탕에 흰 마크, 다크는 흰 바탕에 검정 마크
const github =
  'bg-black text-white [--logo-color:#fff] dark:bg-white dark:text-black dark:[--logo-color:#000]';

/**
 * 연결해서 가져오기 버튼. provider="github"는 GitHub 마크가 붙는 흑백 버튼이고,
 * "google" · "apple"은 그 로고가 디자인 시스템에 없어 글자만 있는 흰 면(outline) 버튼이다. pending이면 누를 수 없고 화면 읽기에 진행 중으로 읽힌다
 */
export function ImportButton({
  provider,
  pending,
  className,
  disabled,
  ...props
}: Omit<ComponentProps<typeof Button>, 'variant' | 'size' | 'icon'> & {
  provider: 'github' | 'google' | 'apple';
  pending?: boolean;
}) {
  return (
    <Button
      type="button"
      variant={provider === 'github' ? 'plain' : 'outline'}
      icon={provider === 'github' ? 'github' : undefined}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      className={cn(capsule, provider === 'github' && github, className)}
      {...props}
    />
  );
}

/** 가져오기 실패 · 빈 목록 안내 */
export function ImportNotice({ children }: { children: string | null }) {
  return (
    children && (
      <Text variant="caption" tone="destructive" role="alert" className="px-1">
        {children}
      </Text>
    )
  );
}
