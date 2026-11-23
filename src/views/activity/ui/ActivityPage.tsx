'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Button, Empty, EmptyHeader, EmptyTitle } from '@dearby/design-system';
import {
  ActivityDetailSkeleton,
  ActivityDetailView,
  ApplyButton,
  joinsInApp,
  isActivityMissing,
  useActivity,
  useActivitySelection,
} from '@/entities/activity';
import { TimelineCards, useTimeline } from '@/features/activity-timeline';
import { openLogin } from '@/features/auth';
import {
  CalendarFeedTile,
  CalendarFileTile,
  SaveActivityTile,
} from '@/features/save-activity';
import { MyRecordCard, StageQuestionCard } from '@/features/record-stages';
import { TimetableSummary } from '@/features/timetable';
import { Curriculum } from '@/features/assignments';
import { PeopleEntry } from '@/features/contact-share';
import { TeamEntry } from '@/features/my-team';
import { RelatedCard } from '@/features/related-activity';
import { JoinBar, useJoinFlow } from '@/features/join-activity';
import {
  ActivityHostMenu,
  RelatedSheet,
  TeamSettingsSheet,
  TrackSettingsSheet,
  useActivityHost,
} from '@/features/open-activity';
import { ActivityAlert } from '@/features/recruitment-alert';
import {
  cameFromApp,
  startNavigation,
  useMediaQuery,
  WIDE_QUERY,
} from '@/shared/lib';
import { LoadError, LoadingRegion, ShareButton } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

/**
 * 활동 상세(/activities/{id}, #83 · #103): 좁은 화면의 홈에서 행을 누르면 오는 화면이다. 서버의 활동(GET /v1/activities/{id})을
 * ActivityDetailView로 그린다. 받는 동안은 스켈레톤, 없는 활동(404)이면 안내, 실패하면 다시 시도다. "신청하러 가기"(앱 참여 활동은 참여 막대, features/join-activity)는 탭 막대 위에 떠 있다(셸의 floating). 머리 오른쪽은 공유, 개설자는 ⋯(공유 · 모집 닫기). 모집 예정인 활동은 행동 타일 줄에 "열리면 알림"(features/recruitment-alert).
 * 홈에서 골라 온 활동을 보다가 화면을 넓히면(펼치면) 그 행이 골라진 홈의 두 칸으로 돌아간다(시안 "접는 기기" 연속성).
 * 주소로 바로 연 상세는 넓은 화면에서도 이 한 열 그대로다
 */
export function ActivityPage({ id }: { id: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  // 연 과제(알림 ASSIGNMENT_POSTED · ASSIGNMENT_DUE가 ?assignment=로 연다)
  const assignmentRoute = {
    openId: params.get('assignment'),
    setOpenId: (assignmentId: string | null) =>
      router.replace(
        assignmentId
          ? `${pathname}?assignment=${encodeURIComponent(assignmentId)}`
          : pathname,
        { scroll: false },
      ),
  };
  const wide = useMediaQuery(WIDE_QUERY);
  const fromHome = useActivitySelection((state) => state.selection?.id === id);
  const { data: activity, error, refetch } = useActivity(id);
  const join = useJoinFlow(activity);
  // 일정 카드와 장소 칸이 같은 타임라인(고른 트랙으로 해석한 일정)을 쓴다
  const timeline = useTimeline(id);
  const host = useActivityHost(activity);

  // 되돌아가기는 한 번만 부른다(효과가 다시 돌아도 이력을 두 칸 넘지 않게)
  const returned = useRef(false);
  useEffect(() => {
    if (!wide || !fromHome || returned.current) return;
    returned.current = true;
    // 홈에서 눌러 온 화면이라 바로 앞 이력이 홈이다. 되돌아가야 넓힘과 좁힘을 되풀이해도 이력이 쌓이지 않는다
    router.back();
  }, [wide, fromHome, router]);

  return (
    <AppShell
      active="home"
      title="활동"
      back={{
        // 홈이나 프로그램 · 조직 화면에서 왔으면 보던 자리로 돌아가고, 주소로 바로 열었으면 홈으로 간다
        onClick: () => {
          if (fromHome || cameFromApp()) return router.back();
          startNavigation('/');
          router.push('/');
        },
      }}
      // 머리 오른쪽: 개설자(activity.edit · participant.view)는 ⋯(공유 · 참여자 · 지원서 질문 · 모집 닫기), 그 밖에는 공유
      actions={
        activity &&
        (host.canEdit ||
        host.canViewParticipants ||
        host.canManageTeams ||
        host.canManageAssignments ? (
          <ActivityHostMenu
            title={activity.name}
            host={host}
            onParticipants={() => {
              const href = `/open/activities/${activity.id}/participants`;
              startNavigation(href);
              router.push(href);
            }}
            onAssignments={() => {
              const href = `/open/activities/${activity.id}/assignments`;
              startNavigation(href);
              router.push(href);
            }}
            onEdit={() => {
              const href = `/open/activities/${activity.id}/edit`;
              startNavigation(href);
              router.push(href);
            }}
            onSchedule={() => {
              const href = `/open/activities/${activity.id}/schedule`;
              startNavigation(href);
              router.push(href);
            }}
            onTeams={() => {
              const href = `/open/activities/${activity.id}/teams`;
              startNavigation(href);
              router.push(href);
            }}
            onQuestions={() => {
              const href = `/open/activities/${activity.id}/questions`;
              startNavigation(href);
              router.push(href);
            }}
          />
        ) : (
          <ShareButton title={activity.name} />
        ))
      }
      floating={
        activity &&
        (!joinsInApp(activity) ? (
          <ApplyButton activity={activity} />
        ) : (
          join.view.type !== 'none' && <JoinBar flow={join} />
        ))
      }
    >
      <LoadingRegion loading={!activity && !error}>
        {activity ? (
          <ActivityDetailView
            activity={activity}
            placeSchedules={timeline.timeline?.schedules}
            // 선발 과정 카드와 일정 카드(타임라인이 없는 서버에서는 지금의 일정 묶음)
            timeline={(fallback) => (
              <>
                {/* 발표가 지난 선발 단계의 결과 질문은 일정 카드 위 첫 카드(시안 ㉖-b3) */}
                <StageQuestionCard activity={activity} />
                <TimelineCards
                  activity={activity}
                  flow={timeline}
                  fallback={fallback}
                />
                <TimetableSummary activity={activity} />
                <PeopleEntry activityId={activity.id} />
                <TeamEntry
                  activityId={activity.id}
                  external={!joinsInApp(activity)}
                />
                <RelatedCard activity={activity} />
                <Curriculum activity={activity} route={assignmentRoute} />
                <MyRecordCard activity={activity} />
              </>
            )}
            approved={host.approved}
            // 모집 예정인 활동의 행동 타일: "열리면 알림"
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
        ) : isActivityMissing(error) ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>활동을 찾을 수 없어요</EmptyTitle>
            </EmptyHeader>
            <Button asChild variant="mint">
              <Link href="/" onNavigate={() => startNavigation('/')}>
                홈으로
              </Link>
            </Button>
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
      {activity && host.canEdit && (
        <RelatedSheet activity={activity} host={host} />
      )}
      {activity && host.canSetTeams && (
        <TeamSettingsSheet activity={activity} host={host} />
      )}
      {activity && host.canSetTracks && (
        <TrackSettingsSheet activity={activity} host={host} />
      )}
    </AppShell>
  );
}
