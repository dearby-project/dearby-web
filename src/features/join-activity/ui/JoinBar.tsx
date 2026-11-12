'use client';

import { Button, ButtonGroup, Sheet, Text } from '@dearby/design-system';
import { AdaptiveSheetContent, ConfirmDialog } from '@/shared/ui';
import type { JoinFlow } from '../model/join-flow';

/** 내 상태 글 */
const STATE = {
  pending: '승인 대기 중',
  approved: '참여 확정',
  rejected: '참여하지 못했어요',
} as const;

/**
 * 회차 상세의 참여 막대(시안 ㉙-d 하단 CTA, 탭 막대 위 · 넓은 화면 홈은 칸 바닥): 참여 전에는 참여하기 · 참여 신청(확인 시트 ㉙-e),
 * 모집 중이 아니면 누를 수 없는 모집 예정 · 마감, 신청한 뒤에는 상태 글과 취소(다시 신청할 수 있으면 다시 신청).
 * 누를 수 없는 버튼은 반투명이라 내용 위에 떠 있어도 뒤가 비치지 않게 바탕색 면을 깐다(ApplyButton과 같다).
 * 그릴 것이 없으면(view none) 부르는 쪽이 막대 자리째 비운다(셸의 floating이 아래 여백을 잡는다)
 */
export function JoinBar({ flow }: { flow: JoinFlow }) {
  const { view } = flow;
  if (view.type === 'none') return null;
  return (
    <>
      {view.type === 'join' ? (
        <Button size="lg" block onClick={flow.start}>
          {view.label}
        </Button>
      ) : view.type === 'closed' ? (
        <div className="rounded-[14px] bg-background">
          <Button size="lg" block disabled>
            {view.label}
          </Button>
        </div>
      ) : (
        <ButtonGroup
          variant="glass"
          className="h-16 w-full items-center gap-2 pl-5 pr-2"
        >
          <Text
            as="p"
            variant="body"
            weight="semibold"
            role="status"
            className="flex-1"
          >
            {STATE[view.type]}
          </Text>
          {view.type === 'rejected' ? (
            view.retry && (
              <Button className="rounded-full" onClick={flow.start}>
                다시 신청
              </Button>
            )
          ) : (
            <Button
              variant="plain"
              className="rounded-full text-destructive"
              onClick={flow.openCancel}
            >
              {view.type === 'pending' ? '신청 취소' : '참여 취소'}
            </Button>
          )}
        </ButtonGroup>
      )}
      <Sheet open={flow.confirming} onOpenChange={flow.setConfirming}>
        <AdaptiveSheetContent
          title={flow.instant ? '참여할까요' : '참여를 신청할까요'}
        >
          <div className="flex flex-col gap-4 pb-1 pt-2">
            <Text as="p" variant="body" tone="muted">
              개설자에게 이름 · 핸들 · 사진이 보여요
            </Text>
            {flow.applyError && (
              <Text variant="caption" tone="destructive" role="alert">
                {flow.applyError}
              </Text>
            )}
            <Button
              size="lg"
              block
              disabled={flow.applying}
              aria-busy={flow.applying || undefined}
              onClick={flow.confirm}
            >
              {flow.instant ? '참여' : '신청'}
            </Button>
          </div>
        </AdaptiveSheetContent>
      </Sheet>
      <ConfirmDialog
        open={flow.canceling}
        onOpenChange={flow.setCanceling}
        title={view.type === 'pending' ? '신청 취소' : '참여 취소'}
        message="취소하면 이 활동의 내 기록이 지워져요"
        action="취소하기"
        variant="destructive-fill"
        pending={flow.removing}
        error={flow.cancelError}
        onConfirm={flow.confirmCancel}
      />
    </>
  );
}
