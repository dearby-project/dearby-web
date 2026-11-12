'use client';

import {
  Avatar,
  Icon,
  ItemGroup,
  ListRow,
  Segmented,
  Text,
} from '@dearby/design-system';
import type { ApprovalStatus, Participant } from '@/entities/participation';
import type { ParticipantsFlow } from '../model/participants-flow';

/** 이름이 없으면(프로필 없음) 핸들, 그것도 없으면 이 글 */
export const nameOf = (participant: Participant) =>
  participant.name ?? participant.handle ?? '이름 없음';

/** 행의 앞 사진(없으면 첫 글자) */
export const avatarOf = (participant: Participant, size: 'sm' | 'md') => (
  <Avatar
    size={size}
    src={participant.imageUrl ?? undefined}
    fallback={nameOf(participant).slice(0, 1)}
  />
);

const EMPTY: Record<ApprovalStatus, string> = {
  PENDING: '승인을 기다리는 신청이 없어요',
  APPROVED: '아직 참여한 사람이 없어요',
  REJECTED: '거절한 신청이 없어요',
};

/**
 * 참여자 목록(시안 ㉙-k): 승인 대기 | 참여 중(| 거절, 있을 때만) 분할 전환과 기본 프로필 행. 행을 누르면 결정 시트.
 * 시안 행의 조건 근거 한 줄(인증됨)은 서버에 없다
 */
export function ParticipantList({ flow }: { flow: ParticipantsFlow }) {
  const { counts } = flow;
  const tabs: ApprovalStatus[] =
    counts.REJECTED > 0 || flow.tab === 'REJECTED'
      ? ['PENDING', 'APPROVED', 'REJECTED']
      : ['PENDING', 'APPROVED'];
  return (
    <div className="flex flex-col gap-5 pt-2">
      <Segmented
        label="참여자 나누기"
        items={tabs}
        value={flow.tab}
        onChange={flow.setTab}
        labels={{
          PENDING: `승인 대기 ${counts.PENDING}`,
          APPROVED: `참여 중 ${counts.APPROVED}`,
          REJECTED: `거절 ${counts.REJECTED}`,
        }}
      />
      {flow.shown.length === 0 ? (
        <Text variant="body" tone="muted" className="py-10 text-center">
          {EMPTY[flow.tab]}
        </Text>
      ) : (
        <ItemGroup>
          {flow.shown.map((participant) => (
            <ListRow
              key={participant.userId}
              media={avatarOf(participant, 'sm')}
              title={nameOf(participant)}
              subtitle={
                participant.handle ? `@${participant.handle}` : undefined
              }
              trailing={<Icon name="chevronRight" className="size-4" />}
              onClick={() => flow.select(participant)}
            />
          ))}
        </ItemGroup>
      )}
    </div>
  );
}
