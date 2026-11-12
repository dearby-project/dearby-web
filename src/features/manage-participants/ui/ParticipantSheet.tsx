'use client';

import Link from 'next/link';
import { Button, ItemGroup, ListRow, Sheet, Text } from '@dearby/design-system';
import { startNavigation } from '@/shared/lib';
import { AdaptiveSheetContent } from '@/shared/ui';
import type { ParticipantsFlow } from '../model/participants-flow';
import { avatarOf, nameOf } from './ParticipantList';

/** 신청한 때(서울 날짜와 시각) */
const appliedText = (iso: string) =>
  new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(iso));

/**
 * 참여자 시트(시안 ㉙-k2 최소 정보): 기본 프로필(핸들이 있으면 공개 프로필로) · 신청한 때, 아래 결정 버튼.
 * 대기는 거절 | 승인, 참여 중은 내보내기(서버의 거절), 거절은 승인. 내보내기 · 거절은 다시 승인할 수 있다.
 * 시안의 조건 근거 · 인증 이력 · 폼 답변 · 디스코드 이름과 거절 사유 시트(㉙-k3)는 서버에 없다(#187)
 */
export function ParticipantSheet({ flow }: { flow: ParticipantsFlow }) {
  const participant = flow.selected;
  const href = participant?.handle ? `/users/${participant.handle}` : null;
  return (
    <Sheet
      open={participant !== undefined}
      onOpenChange={(open) => !open && flow.select(null)}
    >
      <AdaptiveSheetContent title="참여자">
        {participant && (
          <div className="flex flex-col gap-4 pb-1 pt-2">
            <ItemGroup>
              {href ? (
                <ListRow
                  asChild
                  media={avatarOf(participant, 'md')}
                  title={nameOf(participant)}
                  subtitle={`@${participant.handle}`}
                >
                  <Link href={href} onNavigate={() => startNavigation(href)} />
                </ListRow>
              ) : (
                <ListRow
                  media={avatarOf(participant, 'md')}
                  title={nameOf(participant)}
                />
              )}
              <ListRow
                title="신청"
                trailing={appliedText(participant.appliedAt)}
              />
            </ItemGroup>
            {flow.decideError && (
              <Text variant="caption" tone="destructive" role="alert">
                {flow.decideError}
              </Text>
            )}
            <div className="flex gap-3">
              {participant.approvalStatus !== 'REJECTED' && (
                <Button
                  variant="outline"
                  size="lg"
                  className="flex-1"
                  disabled={flow.deciding}
                  onClick={() => flow.decide('REJECTED')}
                >
                  {participant.approvalStatus === 'APPROVED'
                    ? '내보내기'
                    : '거절'}
                </Button>
              )}
              {participant.approvalStatus !== 'APPROVED' && (
                <Button
                  size="lg"
                  className="flex-1"
                  disabled={flow.deciding}
                  aria-busy={flow.deciding || undefined}
                  onClick={() => flow.decide('APPROVED')}
                >
                  승인
                </Button>
              )}
            </div>
          </div>
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}
