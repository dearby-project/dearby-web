'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@dearby/design-system';
import {
  isProfileMissing,
  useMyProfile,
  useUpdateProfile,
} from '@/entities/profile';
import {
  EditProfileForm,
  EditProfileFormSkeleton,
} from '@/features/edit-profile';
import { EditProjectList } from '@/features/edit-project';
import { LoadError, LoadingRegion } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

const FORM_ID = 'edit-profile';

/**
 * 프로필 수정(시안 ㉗-b, 로그인해야 열린다): 우상단 완료로 저장하고 내 프로필로 돌아간다. 프로필이 없으면 내 프로필(만들기)로 보낸다.
 * 아래 프로젝트 묶음(시안 ㉙-u)은 시트로 만들고 고치며 완료와 따로 바로 저장된다.
 * 불러오는 동안은 수정 폼 스켈레톤을 그린다
 */
export function ProfileEditPage() {
  const router = useRouter();
  const { data: profile, error, refetch } = useMyProfile();
  const update = useUpdateProfile();
  const missing = isProfileMissing(error);

  useEffect(() => {
    if (missing) router.replace('/profile');
  }, [missing, router]);

  return (
    <AppShell
      active="profile"
      title="프로필 수정"
      actions={
        profile && (
          <Button
            type="submit"
            form={FORM_ID}
            size="sm"
            disabled={update.isPending}
          >
            완료
          </Button>
        )
      }
    >
      <LoadingRegion loading={!profile && !error}>
        {profile ? (
          <>
            <EditProfileForm
              id={FORM_ID}
              profile={profile}
              error={update.error}
              onSubmit={(patch) =>
                update.mutate(patch, {
                  onSuccess: () => router.push('/profile'),
                })
              }
            />
            <div className="mt-6">
              <EditProjectList />
            </div>
          </>
        ) : !error ? (
          <EditProfileFormSkeleton />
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
