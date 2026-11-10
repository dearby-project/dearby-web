'use client';

import type { ReactNode } from 'react';
import {
  AvatarFallback,
  AvatarImage,
  AvatarRoot,
  Badge,
  cn,
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from '@dearby/design-system';
import { appKind } from '../lib/label';
import type { RelatedApp } from '../model/types';

/** 관련 앱 아이콘(시안 .apic): App Store가 준 아이콘, 없으면 청록 바탕에 이름 첫 글자. sm은 목록 행 오른쪽(26), md는 앱 행(34) */
export function AppIcon({
  app,
  size = 'md',
}: {
  app: Pick<RelatedApp, 'name' | 'iconUrl'>;
  size?: 'sm' | 'md';
}) {
  return (
    <AvatarRoot
      className={cn(
        'shrink-0 overflow-hidden',
        size === 'sm'
          ? 'size-[26px] rounded-[7px]'
          : 'size-[34px] rounded-[9px]',
      )}
    >
      {app.iconUrl && (
        <AvatarImage
          src={app.iconUrl}
          alt=""
          className="size-full object-cover"
        />
      )}
      <AvatarFallback
        className={cn(
          'grid size-full place-items-center bg-accent-foreground font-bold text-white',
          size === 'sm' ? 'text-[12px]' : 'text-[15px]',
        )}
      >
        {Array.from(app.name ?? '')[0]}
      </AvatarFallback>
    </AvatarRoot>
  );
}

/**
 * 관련 앱 캡슐(시안 ㉙-u9 · ㉙-u6): App Store에서 찾았으면 출시, 링크로 넣은 앱(appSource LINK)만 직접 입력.
 * 콘솔로 불러온 앱(PLAY_CONSOLE · APP_STORE_CONNECT)과 웹이 모르는 값은 캡슐이 없다. 미출시는 콘솔 확인(2단계)이 생긴 뒤 붙인다
 */
export function AppBadges({
  app,
}: {
  app: Pick<RelatedApp, 'released' | 'appSource'>;
}) {
  return (
    <>
      {app.released && (
        <Badge variant="mint" size="sm">
          출시
        </Badge>
      )}
      {app.appSource === 'LINK' && (
        <Badge variant="muted" size="sm">
          직접 입력
        </Badge>
      )}
    </>
  );
}

/**
 * 관련 앱 행(시안 ㉙-u7·㉙-u9, 묶음 목록 안): 아이콘 · 이름 · 플랫폼 · 링크 종류, 오른쪽 캡슐.
 * 앱 부분은 그 링크(스토어·서비스)를 새 탭으로 연다. end는 캡슐 뒤에 붙는 동작(폼의 빼기 등)
 */
export function RelatedAppRow({
  app,
  end,
}: {
  app: RelatedApp;
  end?: ReactNode;
}) {
  return (
    <Item>
      <a
        href={app.url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-w-0 flex-1 items-center gap-3 py-1"
      >
        <AppIcon app={app} />
        <ItemContent>
          <ItemTitle>{app.name}</ItemTitle>
          <ItemDescription>{appKind(app)}</ItemDescription>
        </ItemContent>
      </a>
      <ItemActions className="gap-1">
        <AppBadges app={app} />
        {end}
      </ItemActions>
    </Item>
  );
}
