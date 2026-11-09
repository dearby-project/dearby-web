'use client';

import type { ReactNode } from 'react';
import { RowList, Text } from '@dearby/design-system';
import { ProfileSummarySkeleton } from '@/entities/profile';
import { ProjectRowSkeleton } from '@/entities/project';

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

export function ProjectsSection({ children }: { children: ReactNode }) {
  return (
    <section className="mt-8">
      <Text variant="subtitle" as="h2">
        프로젝트
      </Text>
      {children}
    </section>
  );
}

export function ProjectRowsSkeleton() {
  return (
    <RowList inset={0}>
      {[0, 1, 2].map((i) => (
        <ProjectRowSkeleton key={i} />
      ))}
    </RowList>
  );
}
