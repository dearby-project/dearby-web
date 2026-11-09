'use client';

import Link from 'next/link';
import { Button, RowList, Text } from '@dearby/design-system';
import {
  isProfileMissing,
  ProfileSummary,
  useMyProfile,
} from '@/entities/profile';
import { ProjectRow, useMyProjects } from '@/entities/project';
import { CreateProfileForm } from '@/features/create-profile';
import { LoadError } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

/**
 * 내 프로필(시안 ㉗-a, 로그인해야 열린다): 프로필 머리 아래 프로젝트 목록, 우상단 수정.
 * 활동·팔로우 분할 전환은 서버에 아직 없어 프로젝트만 제목을 달아 둔다. 프로필이 아직 없으면 그 자리에서 만든다.
 */
export function ProfilePage() {
  const { data: profile, error, refetch } = useMyProfile();
  const missing = isProfileMissing(error);
  return (
    <AppShell
      active="profile"
      title={missing ? '프로필 만들기' : '내 프로필'}
      actions={
        profile && (
          <Button asChild variant="outline" size="sm" icon="edit">
            <Link href="/profile/edit">수정</Link>
          </Button>
        )
      }
    >
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-8">
        <div className="max-w-[640px]">
          {profile ? (
            <>
              <ProfileSummary profile={profile} joinedAt={profile.joinedAt} />
              <MyProjects />
            </>
          ) : missing ? (
            <CreateProfileForm />
          ) : (
            error && (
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

/** 내 프로젝트(만든 순서). 프로젝트 추가·상세는 아직 없다 */
function MyProjects() {
  const { data: projects, error, refetch } = useMyProjects();
  return (
    <section className="mt-8">
      <Text variant="subtitle" as="h2">
        프로젝트
      </Text>
      {projects &&
        (projects.length > 0 ? (
          <RowList inset={0}>
            {projects.map((project) => (
              <ProjectRow key={project.id} project={project} />
            ))}
          </RowList>
        ) : (
          <Text variant="body" tone="muted" className="mt-2">
            아직 프로젝트가 없어요
          </Text>
        ))}
      {error && (
        <LoadError
          message="프로젝트를 불러오지 못했어요"
          onRetry={() => void refetch()}
        />
      )}
    </section>
  );
}
