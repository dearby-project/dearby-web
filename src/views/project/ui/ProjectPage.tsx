'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Empty, EmptyHeader, EmptyTitle } from '@dearby/design-system';
import {
  ProjectDetail,
  ProjectDetailSkeleton,
  useProject,
} from '@/entities/project';
import { ProjectSheet } from '@/features/edit-project';
import { ApiError } from '@/shared/api';
import { startNavigation } from '@/shared/lib';
import { LoadError, LoadingRegion } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

/**
 * 프로젝트 상세(시안 ㉙-u7, 로그인해야 열린다). 지금은 주인만 볼 수 있어 남의 프로젝트는 403, 없거나 id 모양이 아니면(404·400) 찾을 수 없다고 보인다.
 * 우상단 수정은 고치기 시트를 열고, 거기서 지우면 내 프로필로 간다. 불러오는 동안은 상세 스켈레톤을 그린다
 */
export function ProjectPage({ id }: { id: string }) {
  const router = useRouter();
  const { data: project, error, refetch } = useProject(id);
  const [editing, setEditing] = useState(false);
  const status = error instanceof ApiError ? error.status : null;
  return (
    <AppShell
      active="profile"
      title="프로젝트"
      actions={
        project && (
          // 360보다 좁으면 연필 아이콘만(내 프로필의 수정과 같은 규칙, #52)
          <Button
            variant="outline"
            size="sm"
            icon="edit"
            className="max-[360px]:w-8 max-[360px]:px-0"
            onClick={() => setEditing(true)}
          >
            <span className="max-[360px]:sr-only">수정</span>
          </Button>
        )
      }
    >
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
      {project && (
        <ProjectSheet
          open={editing}
          onOpenChange={setEditing}
          project={project}
          onDeleted={() => router.replace('/profile')}
        />
      )}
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
        <Link href="/profile" onNavigate={() => startNavigation('/profile')}>
          내 프로필로
        </Link>
      </Button>
    </Empty>
  );
}
