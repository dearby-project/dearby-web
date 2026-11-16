'use client';

import { useRouter } from 'next/navigation';
import { Text } from '@dearby/design-system';
import { useActivity } from '@/entities/activity';
import {
  ManageAssignmentsScreen,
  ManageAssignmentsSkeleton,
} from '@/features/manage-assignments';
import { cameFromApp, startNavigation } from '@/shared/lib';
import { LoadError } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

/** 호스트의 챕터와 과제(/open/activities/{id}/assignments, 로그인해야 열린다). 회차 상세 ⋯ › 챕터와 과제로 온다 */
export function ManageAssignmentsPage({ id }: { id: string }) {
  const router = useRouter();
  const { data: activity, error, refetch } = useActivity(id);
  return (
    <AppShell
      title="챕터와 과제"
      back={{
        onClick: () => {
          if (cameFromApp()) return router.back();
          const href = `/activities/${id}`;
          startNavigation(href);
          router.push(href);
        },
      }}
    >
      {activity ? (
        <>
          <Text as="p" variant="caption" tone="muted" className="truncate pt-1">
            {activity.name}
          </Text>
          <ManageAssignmentsScreen activity={activity} />
        </>
      ) : error ? (
        <LoadError
          message="활동을 불러오지 못했어요"
          onRetry={() => void refetch()}
        />
      ) : (
        <ManageAssignmentsSkeleton />
      )}
    </AppShell>
  );
}
