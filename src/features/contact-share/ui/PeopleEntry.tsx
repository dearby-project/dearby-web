'use client';

import Link from 'next/link';
import { Card, CardTitle, Icon, Text } from '@dearby/design-system';
import { useContactShare, useMyContactShare } from '@/entities/contact-share';
import { useSession } from '@/entities/session';
import { startNavigation } from '@/shared/lib';

export const peopleHref = (activityId: string) =>
  `/activities/${activityId}/people`;

/**
 * 활동 상세의 "참가자" 카드(계약 02 "참가자 목록에서 공유"): 호스트가 연락처 공유를 켠 활동에서 확정된 참가자에게만.
 * 나를 목록에 보였는지에 따라 한 줄과 "참가자 보기 ›"(목록 화면). 닫혔으면(활동이 끝나고 30일) 그렇다고
 */
export function PeopleEntry({ activityId }: { activityId: string }) {
  const signedIn = useSession((state) => state.status === 'signedIn');
  const setting = useContactShare(activityId);
  const mine = useMyContactShare(activityId, {
    enabled: signedIn && setting.data?.enabled === true,
  });
  if (!setting.data?.enabled || !mine.data?.participant) return null;
  const href = peopleHref(activityId);
  return (
    <Card className="mt-4">
      <CardTitle>참가자</CardTitle>
      <Link
        href={href}
        onNavigate={() => startNavigation(href)}
        className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-1 outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="min-w-0 flex-1">
          <Text as="span" variant="innerTitle" className="block">
            {mine.data.closed
              ? '참가자 목록이 닫혔어요'
              : mine.data.shown
                ? '목록에 나를 보이는 중이에요'
                : '같은 활동의 참가자와 명함을 나눠요'}
          </Text>
          <Text as="span" variant="caption" tone="muted" className="block">
            {mine.data.shown
              ? '참가자 보기'
              : '나를 보이면 서로 켠 사람끼리 보여요'}
          </Text>
        </span>
        <Icon name="chevronRight" className="size-5 text-muted-foreground" />
      </Link>
    </Card>
  );
}
