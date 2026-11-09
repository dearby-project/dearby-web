'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import {
  cn,
  Icon,
  Item,
  ItemContent,
  ItemMedia,
  ItemTitle,
  Skeleton,
  TextSkeleton,
} from '@dearby/design-system';

const pressable =
  'flex min-h-11 w-full min-w-0 items-center gap-3 px-4 py-2 text-left outline-none focus-visible:bg-accent/60';

/**
 * 설정의 누르는 줄(시안 ㉗-h .prow): 청록 아이콘 · 이름 · 오른쪽 값 · 꺾쇠. 메일 쓰기(mailto)처럼 앱 밖으로 나가면 꺾쇠 대신 ↗.
 * add면 연결하기 줄(청록 이름). href면 링크, 아니면 onClick button이다.
 * 디자인 시스템 ListRow는 onClick을 주면 button에 Item의 role="listitem"이 덮여 버튼으로 읽히지 않아 줄(listitem) 안에 따로 둔다
 */
export function SettingsRow({
  icon,
  title,
  value,
  add,
  ...action
}: {
  icon: ReactNode;
  title: string;
  value?: string;
  add?: boolean;
} & ({ href: string } | { onClick: () => void })) {
  const external = 'href' in action && action.href.startsWith('mailto:');
  const body = (
    <>
      <ItemMedia variant="icon">{icon}</ItemMedia>
      <ItemContent>
        <ItemTitle className={cn(add && 'text-accent-foreground')}>
          {title}
        </ItemTitle>
      </ItemContent>
      {value && (
        <span className="shrink-0 text-body text-muted-foreground">
          {value}
        </span>
      )}
      <Icon
        name={external ? 'link' : 'chevronRight'}
        className="size-4 shrink-0 text-muted-foreground"
      />
    </>
  );
  return (
    <Item className="p-0">
      {'onClick' in action ? (
        <button type="button" onClick={action.onClick} className={pressable}>
          {body}
        </button>
      ) : external ? (
        <a href={action.href} className={pressable}>
          {body}
        </a>
      ) : (
        <Link href={action.href} className={pressable}>
          {body}
        </Link>
      )}
    </Item>
  );
}

/** 불러오는 동안의 설정 줄(SettingsRow와 같은 높이): 아이콘 자리와 이름 */
export function SettingsRowSkeleton() {
  return (
    <div aria-hidden className="flex min-h-11 items-center gap-3 px-4 py-2">
      <Skeleton className="size-[22px] shrink-0 rounded-full" />
      <TextSkeleton variant="bodyLarge" className="w-32" />
    </div>
  );
}
