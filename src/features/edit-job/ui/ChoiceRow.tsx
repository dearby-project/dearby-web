'use client';

import type { CSSProperties, ReactNode } from 'react';
import { Text } from '@dearby/design-system';

/**
 * 고르기 목록의 한 줄(시안 웹 조직 · 직급 고르기): 왼쪽 로고(선택), 이름과 보조 줄, 오른쪽 라디오(하나만) · 체크(여럿).
 * 줄 전체가 라벨이라 어디를 눌러도 고른다. 묶음(둥근 테두리)과 줄 사이 선은 쓰는 쪽 목록(grouped)이 준다.
 * indent는 나무 목록의 들여쓰기(px)다
 */
export function ChoiceRow({
  media,
  title,
  subtitle,
  badge,
  control,
  indent = 0,
  bold = false,
  tone = 'default',
}: {
  media?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  badge?: ReactNode;
  control: ReactNode;
  indent?: number;
  bold?: boolean;
  tone?: 'default' | 'accent';
}) {
  const style: CSSProperties | undefined = indent
    ? { paddingLeft: 16 + indent }
    : undefined;
  return (
    <label
      style={style}
      className="flex min-h-11 cursor-pointer items-center gap-3 px-4 py-2 transition-colors has-[:focus-visible]:bg-accent/60"
    >
      {media}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-1.5">
          <Text
            as="span"
            variant="bodyLarge"
            weight={bold ? 'semibold' : undefined}
            tone={tone}
            truncate
          >
            {title}
          </Text>
          {badge}
        </span>
        {subtitle && (
          <Text as="span" variant="caption" tone="muted" truncate>
            {subtitle}
          </Text>
        )}
      </span>
      {control}
    </label>
  );
}

/** 묶음 목록(둥근 테두리 · 줄 사이 선). 라디오 묶음(RadioGroup)의 className으로도 쓴다 */
export const GROUPED =
  'grid gap-0 overflow-hidden rounded-md bg-card dark:bg-transparent dark:border dark:border-border [&>label+label]:border-t [&>label+label]:border-border';
