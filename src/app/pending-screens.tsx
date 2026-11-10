'use client';

import { Wordmark } from '@dearby/design-system';
import { ProjectDetailSkeleton } from '@/entities/project';
import { EditProfileFormSkeleton } from '@/features/edit-profile';
import { ProfileContentSkeleton } from '@/views/profile';
import { AccountSettingsSkeleton, ProfileCardSkeleton } from '@/views/settings';
import type { PendingScreen } from '@/widgets/app-shell';

// 화면 안 이동으로 가는 화면(#50): 각 화면의 AppShell과 같은 제목 · 고른 탭, 불러오는 동안의 모양.
// 불러올 데이터가 없는 화면(홈 · 명함 · 알림 · 설정의 알림 · 화면 모드)은 제목과 탭만 바꾼다
const SCREENS: Record<string, PendingScreen> = {
  '/': { title: <Wordmark />, active: 'home' },
  '/cards/mine': { title: '명함', active: 'cards' },
  '/profile': {
    title: '내 프로필',
    active: 'profile',
    skeleton: <ProfileContentSkeleton />,
  },
  '/profile/edit': {
    title: '프로필 수정',
    active: 'profile',
    skeleton: <EditProfileFormSkeleton />,
  },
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
  '/notifications': { title: '알림' },
};

const PROJECT: PendingScreen = {
  title: '프로젝트',
  active: 'profile',
  skeleton: <ProjectDetailSkeleton />,
};

// 활동 상세는 예시 데이터라 불러올 것이 없다(#83)
const ACTIVITY: PendingScreen = { title: '활동', active: 'home' };

export const pendingScreenOf = (href: string): PendingScreen | null =>
  SCREENS[href] ??
  (href.startsWith('/projects/')
    ? PROJECT
    : href.startsWith('/activities/')
      ? ACTIVITY
      : null);
