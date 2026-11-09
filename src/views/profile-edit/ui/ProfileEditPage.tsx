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
 * 프로필 수정(시안 ㉗-b, 로그인해야 열린다): 탭 막대 위에 떠 있는 완료로 저장하고 내 프로필로 돌아간다. 프로필이 없으면 내 프로필(만들기)로 보낸다.
 * 완료는 iOS 아래 검색창처럼 막대와 같은 폭의 유리 캡슐이다(#55). 디자인 시스템 Button glass(막대와 같은 유리 면)에 고정 CTA 크기 lg(52 · 17/600, 시안 .cta),
 * 모양은 시안 .cta와 막대처럼 캡슐이다.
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
      floating={
        profile && (
          <Button
            type="submit"
            form={FORM_ID}
            variant="glass"
            size="lg"
            block
            className="rounded-full"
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
