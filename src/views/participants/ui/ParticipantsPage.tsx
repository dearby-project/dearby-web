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
  AnnounceSheet,
  ParticipantList,
  ParticipantSheet,
  PickBar,
  ResultNoticeRow,
  useParticipantsFlow,
  useSelectionFlow,
} from '@/features/manage-participants';
import { cameFromApp, startNavigation } from '@/shared/lib';
import { ConfirmDialog, LoadError, LoadingRegion } from '@/shared/ui';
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
 * 회차 상세의 ⋯ › 참여자로 온다. 위에 회차 이름, 결과를 알리는 방식, 참여자 목록과 결정 시트 · 선발 표시 · 발표(features/manage-participants).
 * participant.view가 없으면 서버가 403이고 그 안내를 보인다
 */
export function ParticipantsPage({ id }: { id: string }) {
  const router = useRouter();
  const { data: activity } = useActivity(id);
  const flow = useParticipantsFlow(id);
  const selection = useSelectionFlow(id, activity, flow.items);
  const trackNames = new Map(
    (activity?.trackGroups ?? []).flatMap((group) =>
      group.tracks.map((track) => [track.id, track.name] as const),
    ),
  );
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
      floating={selection.picking && <PickBar selection={selection} />}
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
          <div className="flex flex-col gap-5 pt-2">
            <ResultNoticeRow selection={selection} />
            <ParticipantList
              flow={flow}
              selection={selection}
              trackNames={trackNames}
            />
          </div>
        )}
      </LoadingRegion>
      <ParticipantSheet flow={flow} selection={selection} />
      <AnnounceSheet selection={selection} />
      <ConfirmDialog
        open={flow.teamRejecting !== null}
        onOpenChange={(open) => !open && flow.openTeamReject(null)}
        title={`${flow.teamRejecting?.name ?? ''} 팀을 거절할까요`}
        message="팀원 모두의 신청이 거절되고 지원자에게 알려요"
        action="거절하기"
        variant="destructive-fill"
        pending={flow.decidingTeam}
        error={flow.decideTeamError}
        onConfirm={flow.rejectTeam}
      />
      <ConfirmDialog
        open={selection.completingAll}
        onOpenChange={selection.setCompletingAll}
        title="모두 수료로 표시할까요"
        message={`참여 중인 ${selection.uncompleted}명을 수료로 표시해요. 한 사람씩 지울 수 있어요`}
        action="수료로 표시"
        variant="default"
        pending={selection.completeAllPending}
        error={selection.completeAllError}
        onConfirm={selection.completeAll}
      />
    </AppShell>
  );
}
