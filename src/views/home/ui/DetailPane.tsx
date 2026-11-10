'use client';

import { useEffect, useRef } from 'react';
import { ActivityDetail, Button, PaneFooter } from '@dearby/design-system';
import {
  ApplyButton,
  detailOf,
  NOW,
  type HomeActivity,
  type MyActivity,
} from '@/entities/activity';

// 들어오고 나가는 움직임(globals.css). 동작 줄이기면 크로스페이드
const MOTION = {
  right: {
    in: 'motion-safe:animate-pane-push motion-reduce:animate-pane-fade',
    out: 'motion-safe:animate-pane-pop motion-reduce:animate-pane-fade-out',
  },
  left: {
    in: 'motion-safe:animate-pane-fade-left motion-reduce:animate-pane-fade',
    out: 'motion-safe:animate-pane-fade-left-out motion-reduce:animate-pane-fade-out',
  },
};

/**
 * 넓은 화면 홈의 상세 칸(시안 ⑮-a · ⑮-b): 누른 행의 반대쪽 칸을 덮는다. 아래 목록은 그대로 남아 닫으면 보던 자리로 돌아온다.
 * 좌상단 닫기(2026-11-10 사용자 결정)와 Esc로 닫는다. 열리면 초점이 닫기로 오고, 같은 목록의 다른 행을 누르면 내용만 바뀐다(초점은 그 행에 남는다).
 * 고정 CTA는 칸 바닥인데, 웹은 탭 막대가 아래 가운데에 떠 있어 막대 높이만큼 위에 두고 그 아래는 바탕색으로 채운다.
 * closing이면 나가는 움직임을 재생하고 끝나면 onClosed를 부른다
 */
export function DetailPane({
  side,
  activity,
  mine,
  closing,
  onClose,
  onClosed,
}: {
  side: 'left' | 'right';
  activity: HomeActivity;
  mine?: MyActivity;
  closing: boolean;
  onClose: () => void;
  onClosed: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  // 처음 열릴 때만 초점을 옮긴다. 다른 행으로 바꿀 때는 이 부품이 그대로 남아 다시 돌지 않는다
  useEffect(() => closeRef.current?.focus({ preventScroll: true }), []);
  return (
    <section
      aria-label={`${activity.title} 상세`}
      className={`absolute inset-0 z-10 hidden bg-background md:block ${MOTION[side][closing ? 'out' : 'in']}`}
      onAnimationEnd={(event) => {
        if (closing && event.target === event.currentTarget) onClosed();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.defaultPrevented) onClose();
      }}
    >
      <div className="h-full overflow-y-auto px-3 pb-[calc(var(--bar-bottom)+64px)] pt-14">
        {/* 다른 활동으로 바뀌면 내용이 크로스페이드로 바뀐다 */}
        <div key={activity.id} className="animate-in fade-in-0 duration-300">
          <ActivityDetail d={detailOf(activity, mine, NOW)} />
        </div>
      </div>
      <Button
        ref={closeRef}
        variant="glass"
        size="icon"
        icon="close"
        aria-label="상세 닫기"
        className="absolute left-3 top-0"
        onClick={onClose}
      />
      <div className="absolute inset-x-0 bottom-0 h-[calc(var(--bar-bottom)+64px)] bg-background" />
      <div className="absolute inset-x-3 bottom-[calc(var(--bar-bottom)+64px)]">
        <PaneFooter>
          <ApplyButton url={activity.applyUrl} />
        </PaneFooter>
      </div>
    </section>
  );
}
