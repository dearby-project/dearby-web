'use client';

import { useRouter } from 'next/navigation';
import { Text } from '@dearby/design-system';
import { useActivity } from '@/entities/activity';
import { PeopleScreen } from '@/features/contact-share';
import { cameFromApp, startNavigation } from '@/shared/lib';
import { AppShell } from '@/widgets/app-shell';

/** 활동의 참가자 목록(/activities/{id}/people, 로그인해야 열린다). 활동 상세의 "참가자" 카드로 온다 */
export function PeoplePage({ id }: { id: string }) {
  const router = useRouter();
  const { data: activity } = useActivity(id);
  return (
    <AppShell
      active="home"
      title="참가자"
      back={{
        onClick: () => {
          if (cameFromApp()) return router.back();
          const href = `/activities/${id}`;
          startNavigation(href);
          router.push(href);
        },
      }}
    >
      {activity && (
        <Text as="p" variant="caption" tone="muted" className="truncate pt-1">
          {activity.name}
        </Text>
      )}
      <PeopleScreen activityId={id} />
    </AppShell>
  );
}
