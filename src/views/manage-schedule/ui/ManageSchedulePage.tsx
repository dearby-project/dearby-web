'use client';

import { useRouter } from 'next/navigation';
import { Text } from '@dearby/design-system';
import { useActivity } from '@/entities/activity';
import {
  ScheduleHostScreen,
  ScheduleHostSkeleton,
} from '@/features/manage-schedule';
import { cameFromApp, startNavigation } from '@/shared/lib';
import { LoadError } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

/** 호스트의 일정 바꾸기(/open/activities/{id}/schedule, 로그인해야 열린다): 쉬는 날 · 반복 회차 예외 · 보강. 회차 상세 ⋯ › 일정 바꾸기로 온다 */
export function ManageSchedulePage({ id }: { id: string }) {
  const router = useRouter();
  const { data: activity, error, refetch } = useActivity(id);
  return (
    <AppShell
      title="일정 바꾸기"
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
          <ScheduleHostScreen activity={activity} />
        </>
      ) : error ? (
        <LoadError
          message="활동을 불러오지 못했어요"
          onRetry={() => void refetch()}
        />
      ) : (
        <ScheduleHostSkeleton />
      )}
    </AppShell>
  );
}
