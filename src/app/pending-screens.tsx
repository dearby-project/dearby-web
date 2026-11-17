'use client';

import { Wordmark } from '@dearby/design-system';
import { ActivityDetailSkeleton } from '@/entities/activity';
import { ContactsSkeleton, QrPageSkeleton } from '@/views/cards';
import { ProjectDetailSkeleton } from '@/entities/project';
import { EditProfileFormSkeleton } from '@/features/edit-profile';
import { OrganizationPageSkeleton } from '@/views/organization';
import { ProfileContentSkeleton } from '@/views/profile';
import { ProgramPageSkeleton } from '@/views/program';
import { ProgramFormSkeleton } from '@/views/program-form';
import { ActivityFormSkeleton } from '@/views/activity-form';
import { ParticipantsSkeleton } from '@/views/participants';
import { TeamsManagerSkeleton } from '@/features/manage-teams';
import { QuestionsSkeleton } from '@/views/questions';
import { BookmarksSkeleton } from '@/views/bookmarks';
import { MyActivitiesSkeleton } from '@/views/my-activities';
import { NotificationsSkeleton } from '@/views/notifications';
import { TimetableSkeleton, WeekTimetableSkeleton } from '@/features/timetable';
import { AffiliationsSkeleton } from '@/features/affiliation';
import { ManageAssignmentsSkeleton } from '@/features/manage-assignments';
import { ScheduleHostSkeleton } from '@/features/manage-schedule';
import { PeopleSkeleton } from '@/features/contact-share';
import { TeamScreenSkeleton } from '@/features/my-team';
import {
  AccountSettingsSkeleton,
  BlockedUsersSkeleton,
  FollowsSkeleton,
  CalendarSettingsSkeleton,
  ProfileCardSkeleton,
} from '@/views/settings';
import type { PendingScreen } from '@/widgets/app-shell';

// 화면 안 이동으로 가는 화면(#50): 각 화면의 AppShell과 같은 제목 · 고른 탭, 불러오는 동안의 모양.
// 홈 · 발견은 목록마다 자기 스켈레톤을 그려 제목과 탭만 바꾸고, 불러올 데이터가 없는 화면(내 명함 · 알림 · 설정의 알림 · 화면 모드)도 같다
const SCREENS: Record<string, PendingScreen> = {
  '/': { title: <Wordmark />, active: 'home' },
  '/activities': { title: '지원할 수 있는 활동', active: 'home' },
  '/discover': { title: '발견', active: 'discover' },
  '/qr': { title: 'QR', active: 'qr', skeleton: <QrPageSkeleton /> },
  '/contacts': {
    title: '연락처',
    active: 'contacts',
    skeleton: <ContactsSkeleton />,
  },
  '/cards': { title: '내 명함', active: 'qr' },
  '/guest/cards': { title: '받아 둔 명함', active: 'contacts' },
  '/profile': {
    title: '내 프로필',
    active: 'profile',
    skeleton: <ProfileContentSkeleton />,
  },
  '/my-activities': {
    title: '내 활동',
    active: 'home',
    skeleton: <MyActivitiesSkeleton />,
  },
  '/profile/bookmarks': {
    title: '찜한 활동',
    active: 'profile',
    skeleton: <BookmarksSkeleton />,
  },
  '/profile/edit': {
    title: '프로필 수정',
    active: 'profile',
    skeleton: <EditProfileFormSkeleton />,
  },
  '/profile/edit/job': { title: '직업', active: 'profile' },
  '/settings': {
    title: '설정',
    active: 'profile',
    skeleton: (
      <div className="pt-2">
        <ProfileCardSkeleton />
      </div>
    ),
  },
  '/settings/account': {
    title: '계정',
    active: 'profile',
    skeleton: <AccountSettingsSkeleton />,
  },
  '/settings/notifications': { title: '알림', active: 'profile' },
  '/settings/theme': { title: '화면 모드', active: 'profile' },
  '/settings/affiliations': {
    title: '소속',
    active: 'profile',
    skeleton: <AffiliationsSkeleton />,
  },
  '/settings/blocks': {
    title: '차단한 사람',
    active: 'profile',
    skeleton: <BlockedUsersSkeleton />,
  },
  '/settings/follows': {
    title: '팔로우한 곳',
    active: 'profile',
    skeleton: <FollowsSkeleton />,
  },
  '/settings/calendar': {
    title: '캘린더 구독',
    active: 'profile',
    skeleton: <CalendarSettingsSkeleton />,
  },
  '/timetable': {
    title: '내 시간표',
    active: 'home',
    skeleton: <WeekTimetableSkeleton />,
  },
  '/notifications': { title: '알림', skeleton: <NotificationsSkeleton /> },
  '/open': { title: '활동 만들기' },
  '/open/program': {
    title: '프로그램 만들기',
    skeleton: <ProgramFormSkeleton />,
  },
  '/open/program?mode=EVENT': {
    title: '이벤트 만들기',
    skeleton: <ProgramFormSkeleton />,
  },
};

const PARTICIPANTS: PendingScreen = {
  title: '참여자',
  skeleton: <ParticipantsSkeleton />,
};

const QUESTIONS: PendingScreen = {
  title: '지원서 질문',
  skeleton: <QuestionsSkeleton />,
};

const ASSIGNMENTS: PendingScreen = {
  title: '챕터와 과제',
  skeleton: <ManageAssignmentsSkeleton />,
};

const SCHEDULE: PendingScreen = {
  title: '일정 바꾸기',
  skeleton: <ScheduleHostSkeleton />,
};

const ACTIVITY_NEW: PendingScreen = {
  title: '활동 만들기',
  skeleton: <ActivityFormSkeleton />,
};

const PROGRAM_EDIT: PendingScreen = {
  title: '프로그램 수정',
  skeleton: <ProgramFormSkeleton />,
};

const RECEIVED_CARD: PendingScreen = {
  title: '받은 명함',
  active: 'contacts',
};

const CARD: PendingScreen = { title: '명함', active: 'qr' };

const PROJECT: PendingScreen = {
  title: '프로젝트',
  active: 'profile',
  skeleton: <ProjectDetailSkeleton />,
};

const TIMETABLE: PendingScreen = {
  title: '시간표',
  active: 'home',
  skeleton: <TimetableSkeleton />,
};

const PEOPLE: PendingScreen = {
  title: '참가자',
  active: 'home',
  skeleton: <PeopleSkeleton />,
};

const ACTIVITY: PendingScreen = {
  title: '활동',
  active: 'home',
  skeleton: <ActivityDetailSkeleton />,
};

const PROGRAM: PendingScreen = {
  title: '프로그램',
  active: 'home',
  skeleton: <ProgramPageSkeleton />,
};

const ORGANIZATION: PendingScreen = {
  title: '조직',
  active: 'home',
  skeleton: <OrganizationPageSkeleton />,
};

const MY_TEAM: PendingScreen = {
  title: '팀',
  active: 'home',
  skeleton: <TeamScreenSkeleton />,
};

const TEAMS: PendingScreen = {
  title: '팀 나누기',
  skeleton: <TeamsManagerSkeleton />,
};

export const pendingScreenOf = (href: string): PendingScreen | null =>
  SCREENS[href] ??
  (/^\/open\/activities\/[^/]+\/teams/.test(href)
    ? TEAMS
    : /^\/open\/activities\/[^/]+\/participants/.test(href)
      ? PARTICIPANTS
      : /^\/open\/activities\/[^/]+\/assignments/.test(href)
        ? ASSIGNMENTS
        : /^\/open\/activities\/[^/]+\/schedule/.test(href)
          ? SCHEDULE
          : /^\/open\/activities\/[^/]+\/questions/.test(href)
            ? QUESTIONS
            : /^\/open\/programs\/[^/]+\/activity/.test(href)
              ? ACTIVITY_NEW
              : href.startsWith('/open/programs/')
                ? PROGRAM_EDIT
                : href.startsWith('/contacts/')
                  ? RECEIVED_CARD
                  : href.startsWith('/cards/')
                    ? CARD
                    : href.startsWith('/projects/')
                      ? PROJECT
                      : /^\/activities\/[^/]+\/people/.test(href)
                        ? PEOPLE
                        : /^\/activities\/[^/]+\/team/.test(href)
                          ? MY_TEAM
                          : /^\/activities\/[^/]+\/timetable/.test(href)
                            ? TIMETABLE
                            : href.startsWith('/activities/')
                              ? ACTIVITY
                              : href.startsWith('/programs/')
                                ? PROGRAM
                                : href.startsWith('/organizations/')
                                  ? ORGANIZATION
                                  : null);
