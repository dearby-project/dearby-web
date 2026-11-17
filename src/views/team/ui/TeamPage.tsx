'use client';

import { useRouter } from 'next/navigation';
import { Text } from '@dearby/design-system';
import { joinsInApp, useActivity } from '@/entities/activity';
import { TeamScreen } from '@/features/my-team';
import { cameFromApp, startNavigation } from '@/shared/lib';
import { AppShell } from '@/widgets/app-shell';

/** 활동의 내 팀(/activities/{id}/team, 로그인해야 열린다). 활동 상세의 "팀" 카드 · 참여 막대 · 팀 알림으로 온다 */
export function TeamPage({ id }: { id: string }) {
  const router = useRouter();
  const { data: activity } = useActivity(id);
  return (
    <AppShell
      active="home"
      title="팀"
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
      <TeamScreen
        activityId={id}
        external={activity ? !joinsInApp(activity) : undefined}
      />
    </AppShell>
  );
}
