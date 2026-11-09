'use client';

import type { ComponentProps } from 'react';
import Link from 'next/link';
import {
  cn,
  Icon,
  itemVariants,
  ListRow,
  Skeleton,
  TextSkeleton,
} from '@dearby/design-system';
import { startNavigation } from '@/shared/lib';

/**
 * 이동하는 설정 줄(시안 ㉗-h .prow): 디자인 시스템 ListRow(청록 아이콘 · 이름 · 오른쪽 값 · 꺾쇠)에 링크를 둔다.
 * ListRow는 onClick(button)만 받아, 누르는 ListRow와 같은 짜임으로 줄(listitem) 안에 줄 전체를 덮는 링크를 둔다.
 * 메일 쓰기(mailto)처럼 앱 밖으로 나가면 꺾쇠 대신 ↗. 누르면 시트가 열리는 줄은 ListRow의 onClick을 그대로 쓴다
 */
export function LinkRow({
  href,
  value,
  ...row
}: Pick<ComponentProps<typeof ListRow>, 'icon' | 'media' | 'title'> & {
  href: string;
  value?: string;
}) {
  const external = href.startsWith('mailto:');
  const className = cn(itemVariants(), 'min-h-0 self-stretch');
  const body = (
    <>
      <ListRow.Media />
      <ListRow.Body />
      <ListRow.Trailing />
    </>
  );
  return (
    <ListRow
      {...row}
      className="p-0"
      trailing={
        <>
          {value}
          <Icon name={external ? 'link' : 'chevronRight'} className="size-4" />
        </>
      }
    >
      {external ? (
        <a href={href} className={className}>
          {body}
        </a>
      ) : (
        <Link
          href={href}
          className={className}
          onNavigate={() => startNavigation(href)}
        >
          {body}
        </Link>
      )}
    </ListRow>
  );
}

/** 불러오는 동안의 설정 줄(ListRow와 같은 높이): 아이콘 자리와 이름 */
export function SettingsRowSkeleton() {
  return (
    <div aria-hidden className="flex min-h-11 items-center gap-3 px-4 py-2">
      <Skeleton className="size-[22px] shrink-0 rounded-full" />
      <TextSkeleton variant="bodyLarge" className="w-32" />
    </div>
  );
}
