'use client';

import { useRouter } from 'next/navigation';
import { Text } from '@dearby/design-system';
import { useActivity } from '@/entities/activity';
import {
  ScheduleChangesCard,
  TimetableScreen,
  TimetableSkeleton,
} from '@/features/timetable';
import { cameFromApp, startNavigation } from '@/shared/lib';
import { LoadError } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

/**
 * 활동의 시간표(/activities/{id}/timetable, 누구나): 위에 활동 이름, 아래 시간표(features/timetable). 뒤로 가기는 앞 화면,
 * 주소로 바로 열었으면 그 활동 상세
 */
export function ActivityTimetablePage({ id }: { id: string }) {
  const router = useRouter();
  const { data: activity, error, refetch } = useActivity(id);
  return (
    <AppShell
      active="home"
      title="시간표"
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
          <ScheduleChangesCard activityId={activity.id} />
          <TimetableScreen activity={activity} />
        </>
      ) : error ? (
        <LoadError
          message="활동을 불러오지 못했어요"
          onRetry={() => void refetch()}
        />
      ) : (
        <TimetableSkeleton />
      )}
    </AppShell>
  );
}
