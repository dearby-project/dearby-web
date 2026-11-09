'use client';

import Link from 'next/link';
import { Button, Empty, EmptyHeader, EmptyTitle } from '@dearby/design-system';
import {
  ProjectDetail,
  ProjectDetailSkeleton,
  useProject,
} from '@/entities/project';
import { ApiError } from '@/shared/api';
import { LoadError, LoadingRegion } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

/**
 * 프로젝트 상세(시안 ㉙-u7, 로그인해야 열린다). 지금은 주인만 볼 수 있어 남의 프로젝트는 403, 없거나 id 모양이 아니면(404·400) 찾을 수 없다고 보인다.
 * 불러오는 동안은 상세 스켈레톤을 그린다
 */
export function ProjectPage({ id }: { id: string }) {
  const { data: project, error, refetch } = useProject(id);
  const status = error instanceof ApiError ? error.status : null;
  return (
    <AppShell active="profile" title="프로젝트">
      <LoadingRegion loading={!project && !error}>
        {project ? (
          <ProjectDetail project={project} />
        ) : status === 404 || status === 400 ? (
          <Unavailable title="프로젝트를 찾을 수 없어요" />
        ) : status === 403 ? (
          <Unavailable title="볼 수 없는 프로젝트예요" />
        ) : error ? (
          <LoadError
            message="프로젝트를 불러오지 못했어요"
            onRetry={() => void refetch()}
          />
        ) : (
          <ProjectDetailSkeleton />
        )}
      </LoadingRegion>
    </AppShell>
  );
}

/** 없는 프로젝트(지웠거나 주소가 틀림)와 볼 수 없는 남의 프로젝트 */
function Unavailable({ title }: { title: string }) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>{title}</EmptyTitle>
      </EmptyHeader>
      <Button asChild variant="mint">
        <Link href="/profile">내 프로필로</Link>
      </Button>
    </Empty>
  );
}
