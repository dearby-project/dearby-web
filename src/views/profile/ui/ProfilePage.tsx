'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { Button, RowList, Text } from '@dearby/design-system';
import {
  isProfileMissing,
  ProfileSummary,
  ProfileSummarySkeleton,
  useMyProfile,
} from '@/entities/profile';
import {
  ProjectRow,
  ProjectRowSkeleton,
  useMyProjects,
} from '@/entities/project';
import { openCreateProfile } from '@/features/create-profile';
import { startNavigation } from '@/shared/lib';
import { LoadError, LoadingRegion } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

/**
 * 내 프로필(시안 ㉗-a, 로그인해야 열린다): 프로필 머리 아래 프로젝트 목록, 우상단 수정.
 * 활동·팔로우 분할 전환은 서버에 아직 없어 프로젝트만 제목을 달아 둔다. 프로필이 아직 없으면 처음 로그인 모달(프로필 만들기)이 뜨고,
 * 닫으면 그 자리에 다시 여는 버튼을 둔다.
 * 불러오는 동안은 프로필 머리·프로젝트 행 스켈레톤을 그린다(로그인 상태를 되찾는 동안도 같다).
 */
export function ProfilePage() {
  const { data: profile, error, refetch } = useMyProfile();
  const missing = isProfileMissing(error);
  return (
    <AppShell
      active="profile"
      title="내 프로필"
      actions={
        profile && (
          // 360보다 좁으면 "수정" 글자를 화면 읽기에만 남기고 32 동그라미 연필 버튼으로(#52, 프로젝트 화면과 같다).
          // 글자 버튼은 머리 오른쪽이 187이라 약 329부터 제목이 한 줄이고, 아이콘만이면 약 289부터라 양쪽 모두 30쯤 여유가 있다
          <Button
            asChild
            variant="outline"
            size="sm"
            icon="edit"
            className="max-[360px]:w-8 max-[360px]:px-0"
          >
            <Link
              href="/profile/edit"
              onNavigate={() => startNavigation('/profile/edit')}
            >
              <span className="max-[360px]:sr-only">수정</span>
            </Link>
          </Button>
        )
      }
    >
      <LoadingRegion loading={!profile && !error}>
        {profile ? (
          <>
            <ProfileSummary profile={profile} joinedAt={profile.joinedAt} />
            <MyProjects />
          </>
        ) : missing ? (
          <div className="flex flex-col items-start gap-3 py-6">
            <Text variant="body">아직 프로필이 없어요</Text>
            <Button variant="mint" size="sm" onClick={openCreateProfile}>
              프로필 만들기
            </Button>
          </div>
        ) : error ? (
          <LoadError
            message="프로필을 불러오지 못했어요"
            onRetry={() => void refetch()}
          />
        ) : (
          <ProfileContentSkeleton />
        )}
      </LoadingRegion>
    </AppShell>
  );
}

/**
 * 불러오는 동안의 내 프로필: 프로필 머리와 프로젝트 묶음의 스켈레톤.
 * 이 화면이 불러올 때와 이 화면으로 가는 동안(AppShell의 도착 화면) 함께 쓴다
 */
export function ProfileContentSkeleton() {
  return (
    <>
      <ProfileSummarySkeleton joined />
      <ProjectsSection>
        <ProjectRowsSkeleton />
      </ProjectsSection>
    </>
  );
}

function ProjectsSection({ children }: { children: ReactNode }) {
  return (
    <section className="mt-8">
      <Text variant="subtitle" as="h2">
        프로젝트
      </Text>
      {children}
    </section>
  );
}

function ProjectRowsSkeleton() {
  return (
    <RowList inset={0}>
      {[0, 1, 2].map((i) => (
        <ProjectRowSkeleton key={i} />
      ))}
    </RowList>
  );
}

/** 내 프로젝트(만든 순서). 행을 누르면 상세로 가고, 추가는 프로필 수정에서 한다 */
function MyProjects() {
  const { data: projects, error, refetch } = useMyProjects();
  return (
    <ProjectsSection>
      <LoadingRegion loading={!projects && !error}>
        {projects ? (
          projects.length > 0 ? (
            <RowList inset={0}>
              {projects.map((project) => (
                <ProjectRow key={project.id} project={project} />
              ))}
            </RowList>
          ) : (
            <Text variant="body" tone="muted" className="mt-2">
              아직 프로젝트가 없어요
            </Text>
          )
        ) : error ? (
          <LoadError
            message="프로젝트를 불러오지 못했어요"
            onRetry={() => void refetch()}
          />
        ) : (
          <ProjectRowsSkeleton />
        )}
      </LoadingRegion>
    </ProjectsSection>
  );
}
