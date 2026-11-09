'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@dearby/design-system';
import {
  isProfileMissing,
  useMyProfile,
  useUpdateProfile,
} from '@/entities/profile';
import { EditProfileForm } from '@/features/edit-profile';
import { LoadError } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

const FORM_ID = 'edit-profile';

/** 프로필 수정(시안 ㉗-b, 로그인해야 열린다): 우상단 완료로 저장하고 내 프로필로 돌아간다. 프로필이 없으면 내 프로필(만들기)로 보낸다 */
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
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-8">
        <div className="max-w-[640px]">
          {profile ? (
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
          ) : (
            error &&
            !missing && (
              <LoadError
                message="프로필을 불러오지 못했어요"
                onRetry={() => void refetch()}
              />
            )
          )}
        </div>
      </div>
    </AppShell>
  );
}
