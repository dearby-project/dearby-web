'use client';

import Link from 'next/link';
import {
  Item,
  ItemContent,
  ItemMedia,
  Text,
  Thumbnail,
} from '@dearby/design-system';
import { DEFAULT_COLOR, type OrganizationSummary } from '@/entities/program';
import { startNavigation } from '@/shared/lib';

/** 하위 조직 행(시안 ⑦): 64 썸네일(로고 · 자동 아이콘, 없으면 브랜드 색 위 첫 글자)과 이름. 누르면 그 조직 화면. 발견의 조직 묶음도 쓴다 */
export function OrganizationRow({
  organization,
  sub,
}: {
  organization: OrganizationSummary;
  /** 이름 아래 보조 줄(발견의 "활동 5개") */
  sub?: string;
}) {
  const href = `/organizations/${organization.id}`;
  return (
    <Item
      asChild
      size="row"
      // 썸네일과 이름은 세로 가운데로 맞춘다(2026-11-17 사용자 결정, 활동 행과 같다)
      className="-mx-3 w-[calc(100%+24px)] items-center px-3 pressable"
    >
      <Link href={href} onNavigate={() => startNavigation(href)}>
        <ItemMedia className="w-16">
          <Thumbnail
            thumb={{
              logo:
                organization.logoUrl ?? organization.autoIconUrl ?? undefined,
              color: organization.brandColor ?? DEFAULT_COLOR,
              letter: organization.initial,
            }}
          />
        </ItemMedia>
        <ItemContent className="justify-center">
          <Text variant="rowTitle" lines={2}>
            {organization.name}
          </Text>
          {sub && (
            <Text variant="caption" tone="muted" className="mt-0.5">
              {sub}
            </Text>
          )}
        </ItemContent>
      </Link>
    </Item>
  );
}
