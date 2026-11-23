'use client';

import { useEffect, useRef } from 'react';
import {
  Button,
  Empty,
  EmptyHeader,
  EmptyTitle,
  PaneFooter,
} from '@dearby/design-system';
import {
  ActivityDetailSkeleton,
  ActivityDetailView,
  ApplyButton,
  joinsInApp,
  isActivityMissing,
  useActivity,
} from '@/entities/activity';
import { TimelineCards, useTimeline } from '@/features/activity-timeline';
import { openLogin } from '@/features/auth';
import {
  CalendarFeedTile,
  CalendarFileTile,
  SaveActivityTile,
} from '@/features/save-activity';
import { MyRecordCard } from '@/features/record-stages';
import { TimetableSummary } from '@/features/timetable';
import { Curriculum } from '@/features/assignments';
import { PeopleEntry } from '@/features/contact-share';
import { RelatedCard } from '@/features/related-activity';
import { JoinBar, useJoinFlow } from '@/features/join-activity';
import { ActivityAlert } from '@/features/recruitment-alert';
import { LoadError, LoadingRegion } from '@/shared/ui';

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
 * 닫기는 화면 머리 줄에 있다(DetailClose). Esc로도, 골랐던 행을 다시 눌러도 닫힌다(#92, HomePage).
 * 같은 목록의 다른 행을 누르면 내용만 바뀐다(초점은 그 행에 남는다).
 * 내용(커버)은 머리 바로 아래에서 시작한다.
 * 고정 CTA는 칸 바닥이다(시안 ⑮-a · ⑮-b). 상세가 떠 있는 동안 탭 막대는 반대편 칸으로 옮겨 가 CTA를 가리지 않는다(셸의 dock).
 * 활동은 패널이 스스로 받는다(목록이 새로 받아져 그 행이 빠져도 열린 상세는 남는다). 받는 동안은 스켈레톤, 없는 활동이면 안내, 실패하면 다시 시도.
 * closing이면 나가는 움직임을 재생하고 끝나면 onClosed를 부른다
 */
export function DetailPane({
  side,
  id,
  closing,
  onClose,
  onClosed,
}: {
  side: 'left' | 'right';
  id: string;
  closing: boolean;
  onClose: () => void;
  onClosed: () => void;
}) {
  const { data: activity, error, refetch } = useActivity(id);
  const join = useJoinFlow(activity);
  // 일정 카드와 장소 칸이 같은 타임라인(고른 트랙으로 해석한 일정)을 쓴다
  const timeline = useTimeline(id);
  // 칸 바닥 CTA: 바깥 링크 활동은 신청 버튼, 앱 참여 활동은 참여 막대(그릴 것이 없으면 바닥째 비운다)
  const footer =
    activity &&
    (!joinsInApp(activity) ? (
      <ApplyButton activity={activity} />
    ) : (
      join.view.type !== 'none' && <JoinBar flow={join} />
    ));
  return (
    <section
      aria-label={activity ? `${activity.name} 상세` : '활동 상세'}
      className={`absolute inset-0 z-10 hidden bg-background md:block ${MOTION[side][closing ? 'out' : 'in']}`}
      onAnimationEnd={(event) => {
        if (closing && event.target === event.currentTarget) onClosed();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.defaultPrevented) onClose();
      }}
    >
      {/* 다른 활동으로 바뀌면 스크롤 칸을 새로 그려 맨 위에서 시작하고, 받는 동안 스켈레톤을 그린 뒤 내용이 페이드인한다. 스크롤바 트랙은 바닥 CTA 자리(100)를 비운다(#91) */}
      <div
        key={id}
        className="h-full overflow-y-auto px-3 [&::-webkit-scrollbar-track]:mb-25"
      >
        <LoadingRegion loading={!activity && !error}>
          {activity ? (
            <div className="animate-in fade-in-0 duration-300">
              <ActivityDetailView
                activity={activity}
                placeSchedules={timeline.timeline?.schedules}
                // 선발 과정 카드와 일정 카드(타임라인이 없는 서버에서는 지금의 일정 묶음)
                timeline={(fallback) => (
                  <>
                    <TimelineCards
                      activity={activity}
                      flow={timeline}
                      fallback={fallback}
                    />
                    <TimetableSummary activity={activity} />
                    <PeopleEntry activityId={activity.id} />
                    <RelatedCard activity={activity} />
                    <Curriculum activity={activity} />
                    <MyRecordCard activity={activity} />
                  </>
                )}
                // 모집 예정인 활동의 행동 타일: "열리면 알림"(활동 화면과 같다)
                actions={
                  // 행동 타일: 내 활동에 추가 → 열리면 알림(모집 예정만) → 캘린더 구독 → 파일로 받기
                  <>
                    <SaveActivityTile activity={activity} bar={join.view} />
                    {activity.recruitmentStatus === 'UPCOMING' && (
                      <ActivityAlert
                        activity={activity}
                        onSignIn={() => openLogin()}
                      />
                    )}
                    <CalendarFeedTile />
                    <CalendarFileTile activity={activity} />
                  </>
                }
              />
            </div>
          ) : isActivityMissing(error) ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>활동을 찾을 수 없어요</EmptyTitle>
              </EmptyHeader>
            </Empty>
          ) : error ? (
            <LoadError
              message="활동을 불러오지 못했어요"
              onRetry={() => void refetch()}
            />
          ) : (
            <ActivityDetailSkeleton />
          )}
        </LoadingRegion>
      </div>
      {footer && (
        <div className="absolute inset-x-3 bottom-0">
          <PaneFooter>{footer}</PaneFooter>
        </div>
      )}
    </section>
  );
}

/**
 * 상세 닫기(2026-11-10 사용자 결정): 화면 머리 줄에, 머리의 액션 그룹(설정 · 알림)과 같은 높이로 둔다(셸의 header 자리, 넓은 화면만).
 * 상세가 오른쪽 칸에 뜨면 오른쪽 칸의 왼쪽 끝, 왼쪽 칸에 뜨면 왼쪽 끝(워드마크 자리, 그동안 워드마크는 감춘다)이다.
 * 머리 줄에 있어 상세를 스크롤해도 그 자리에 남는다. 상세가 처음 열릴 때 초점이 여기로 오고(다른 행으로 바꿀 때는 그대로 남아 다시 옮기지 않는다),
 * 여기서 Esc를 눌러도 닫힌다. 나타나고 사라질 때 0.3초 페이드, 동작 줄이기면 바로
 */
export function DetailClose({
  side,
  closing,
  onClose,
}: {
  side: 'left' | 'right';
  closing: boolean;
  onClose: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <Button
      ref={ref}
      variant="glass"
      size="icon"
      icon="close"
      aria-label="상세 닫기"
      className={`absolute top-1/2 hidden -translate-y-1/2 md:inline-flex motion-reduce:animate-none ${side === 'left' ? 'left-6' : 'left-[calc(50%+24px)]'} ${closing ? 'animate-pane-fade-out' : 'animate-pane-fade'}`}
      onClick={onClose}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose();
      }}
    />
  );
}
