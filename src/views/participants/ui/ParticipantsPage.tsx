'use client';

import { useRouter } from 'next/navigation';
import {
  ActivityRowSkeleton,
  Empty,
  EmptyHeader,
  EmptyTitle,
  RowList,
  Skeleton,
  Text,
} from '@dearby/design-system';
import { useActivity } from '@/entities/activity';
import {
  ParticipantList,
  ParticipantSheet,
  useParticipantsFlow,
} from '@/features/manage-participants';
import { cameFromApp, startNavigation } from '@/shared/lib';
import { LoadError, LoadingRegion } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

/** 참여자 화면의 자리: 나누기 막대와 행 둘 */
export function ParticipantsSkeleton() {
  return (
    <div className="flex flex-col gap-5 pt-2">
      <Skeleton className="h-10 w-full rounded-full" />
      <RowList>
        <ActivityRowSkeleton />
        <ActivityRowSkeleton />
      </RowList>
    </div>
  );
}

/**
 * 개설자의 참여자 화면(시안 ㉙-k, /open/activities/{id}/participants, 로그인해야 열린다).
 * 회차 상세의 ⋯ › 참여자로 온다. 위에 회차 이름, 아래 참여자 목록과 결정 시트(features/manage-participants).
 * participant.view가 없으면 서버가 403이고 그 안내를 보인다
 */
export function ParticipantsPage({ id }: { id: string }) {
  const router = useRouter();
  const { data: activity } = useActivity(id);
  const flow = useParticipantsFlow(id);
  return (
    <AppShell
      title="참여자"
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
      <LoadingRegion loading={flow.loading}>
        {flow.forbidden ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>참여자를 볼 수 있는 사람만 열 수 있어요</EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : flow.failed ? (
          <LoadError
            message="참여자를 불러오지 못했어요"
            onRetry={flow.retry}
          />
        ) : flow.loading ? (
          <ParticipantsSkeleton />
        ) : (
          <ParticipantList flow={flow} />
        )}
      </LoadingRegion>
      <ParticipantSheet flow={flow} />
    </AppShell>
  );
}
