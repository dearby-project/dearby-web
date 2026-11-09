'use client';

import type { ReactNode } from 'react';
import {
  cn,
  Icon,
  Item,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from '@dearby/design-system';

/**
 * 누르는 묶음 목록 줄: 앞 요소 · 제목(추가 줄이면 청록 더하기 아이콘과 청록 글자) · 보조 줄 · 오른쪽 화살표.
 * 디자인 시스템 ListRow는 onClick을 주면 button에 Item의 role="listitem"이 덮여 버튼으로 읽히지 않아,
 * 줄(listitem) 안에 button을 따로 둔다
 */
export function ButtonRow({
  media,
  title,
  subtitle,
  add,
  onClick,
}: {
  media?: ReactNode;
  title: string;
  subtitle?: ReactNode;
  add?: boolean;
  onClick: () => void;
}) {
  return (
    <Item className="p-0">
      <button
        type="button"
        onClick={onClick}
        className="flex min-h-11 w-full min-w-0 items-center gap-3 px-4 py-2 text-left outline-none focus-visible:bg-accent/60"
      >
        {add ? (
          <ItemMedia variant="icon">
            <Icon name="addCircle" />
          </ItemMedia>
        ) : (
          media
        )}
        <ItemContent>
          <ItemTitle className={cn(add && 'text-accent-foreground')}>
            {title}
          </ItemTitle>
          {subtitle && <ItemDescription>{subtitle}</ItemDescription>}
        </ItemContent>
        <Icon
          name="chevronRight"
          className="size-4 shrink-0 text-muted-foreground"
        />
      </button>
    </Item>
  );
}
