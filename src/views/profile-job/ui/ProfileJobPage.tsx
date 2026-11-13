'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { FieldGroup, Skeleton, TextSkeleton } from '@dearby/design-system';
import { isProfileMissing, useMyProfile } from '@/entities/profile';
import { JobSections } from '@/features/edit-job';
import { startNavigation } from '@/shared/lib';
import { LoadError, LoadingRegion } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

const EDIT_PATH = '/profile/edit';

/** 불러오는 동안의 직업 화면: 지금 상태 · 구직 중 두 줄과 현직업 · 희망 직무 묶음 자리 */
function ProfileJobSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-6 pt-2">
      <FieldGroup className="divide-y divide-border">
        {['w-20', 'w-14'].map((width) => (
          <div
            key={width}
            className="flex min-h-11 items-center justify-between px-4 py-2"
          >
            <TextSkeleton variant="bodyLarge" className={width} />
            <TextSkeleton variant="body" className="w-16" />
          </div>
        ))}
      </FieldGroup>
      {[0, 1].map((group) => (
        <div key={group} className="flex flex-col gap-1.5">
          <TextSkeleton variant="caption" className="w-16 px-4" />
          <Skeleton className="h-24 rounded-md" />
        </div>
      ))}
    </div>
  );
}

/**
 * 직업 화면(시안 웹 "직업", 로그인해야 열린다): 프로필 수정의 "직업" 줄에서 들어온다. 지금 상태 · 구직 중 · 현직업 · 희망 직무 · 공개를 바꿀 때마다 바로 저장하고
 * 머리의 뒤로 가기는 프로필 수정으로 간다. 프로필이 없으면 내 프로필(만들기)로 보낸다
 */
export function ProfileJobPage() {
  const router = useRouter();
  const { data: profile, error, refetch } = useMyProfile();
  const missing = isProfileMissing(error);
  useEffect(() => {
    if (missing) router.replace('/profile');
  }, [missing, router]);
  return (
    <AppShell
      active="profile"
      title="직업"
      back={{
        onClick: () => {
          startNavigation(EDIT_PATH);
          router.push(EDIT_PATH);
        },
      }}
    >
      <LoadingRegion loading={!profile && !error}>
        {profile ? (
          <JobSections profile={profile} />
        ) : !error ? (
          <ProfileJobSkeleton />
        ) : (
          !missing && (
            <LoadError
              message="프로필을 불러오지 못했어요"
              onRetry={() => void refetch()}
            />
          )
        )}
      </LoadingRegion>
    </AppShell>
  );
}
