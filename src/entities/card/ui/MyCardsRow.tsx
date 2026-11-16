'use client';

import Link from 'next/link';
import { CardGlyph, Icon, ListGroup, ListRow } from '@dearby/design-system';
import { startNavigation } from '@/shared/lib';
import { CARD_LIMIT } from '../lib/items';
import { MY_CARDS_PATH } from '../lib/paths';

/**
 * 내 명함(명함 관리)으로 가는 줄 하나: 명함 글리프 · "내 명함" · 몇 장인지(받았을 때만) · 꺾쇠.
 * 내 프로필이 쓴다(계약 "QR 교환": "내 명함"은 QR 탭 오른쪽 위와 내 프로필에서 들어간다). 묶음은 설정 · 프로필 수정과 같은 ListGroup
 */
export function MyCardsRow({
  count,
  className,
}: {
  /** 내 명함 장수. 받기 전이면 비워 둔다 */
  count?: number;
  className?: string;
}) {
  return (
    <ListGroup className={className}>
      <ListRow
        asChild
        media={<CardGlyph />}
        title="내 명함"
        trailing={
          <>
            {count !== undefined && `${count} / ${CARD_LIMIT}장`}
            <Icon name="chevronRight" className="size-4" />
          </>
        }
      >
        <Link
          href={MY_CARDS_PATH}
          onNavigate={() => startNavigation(MY_CARDS_PATH)}
        />
      </ListRow>
    </ListGroup>
  );
}
