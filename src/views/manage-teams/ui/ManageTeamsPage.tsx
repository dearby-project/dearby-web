'use client';

import { useRouter } from 'next/navigation';
import { Text } from '@dearby/design-system';
import { useActivity } from '@/entities/activity';
import { TeamsManager } from '@/features/manage-teams';
import { cameFromApp, startNavigation } from '@/shared/lib';
import { AppShell } from '@/widgets/app-shell';

/**
 * 호스트의 팀 나누기 화면(/open/activities/{id}/teams, 로그인해야 열린다). 회차 상세의 ⋯ › 팀 나누기로 온다.
 * participant.decide가 없으면 서버가 403이고 그 안내를 보인다(features/manage-teams)
 */
export function ManageTeamsPage({ id }: { id: string }) {
  const router = useRouter();
  const { data: activity } = useActivity(id);
  return (
    <AppShell
      title="팀 나누기"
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
      <TeamsManager activityId={id} />
    </AppShell>
  );
}
