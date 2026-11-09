'use client';

import { useState } from 'react';
import {
  Badge,
  Icon,
  ItemGroup,
  ListRow,
  Skeleton,
  TextSkeleton,
} from '@dearby/design-system';
import {
  AppIcon,
  PLATFORM_LABEL,
  useMyProjects,
  type Project,
} from '@/entities/project';
import { LoadError, LoadingRegion } from '@/shared/ui';
import { ProjectSheet } from './ProjectSheet';

/**
 * 프로필 수정의 프로젝트 묶음(시안 ㉙-u): 내 프로젝트 줄과 프로젝트 추가. 줄을 누르면 고치기, 추가를 누르면 만들기 시트가 열린다.
 * 시트는 바로 저장되고 프로필 수정의 적용하기와 따로다(시트가 화면 위에 떠서 프로필 수정의 저장하지 않은 입력도 그대로 남는다)
 */
export function EditProjectList() {
  const { data: projects, error, refetch } = useMyProjects();
  const [open, setOpen] = useState(false);
  // 닫히는 동안에도 같은 시트를 그리도록 연 대상을 따로 둔다
  const [target, setTarget] = useState<Project>();
  const openSheet = (project?: Project) => {
    setTarget(project);
    setOpen(true);
  };

  return (
    <section className="flex flex-col gap-1.5">
      <h2 className="px-4 text-caption text-muted-foreground">프로젝트</h2>
      <LoadingRegion loading={!projects && !error}>
        {error && !projects ? (
          <LoadError
            message="프로젝트를 불러오지 못했어요"
            onRetry={() => void refetch()}
          />
        ) : (
          <ItemGroup>
            {projects
              ? projects.map((project) => (
                  <ProjectEditRow
                    key={project.id}
                    project={project}
                    onClick={() => openSheet(project)}
                  />
                ))
              : [0, 1].map((i) => <ProjectEditRowSkeleton key={i} />)}
            <ListRow
              add
              icon="addCircle"
              title="프로젝트 추가"
              trailing={<Icon name="chevronRight" className="size-4" />}
              onClick={() => openSheet()}
            />
          </ItemGroup>
        )}
      </LoadingRegion>
      <ProjectSheet open={open} onOpenChange={setOpen} project={target} />
    </section>
  );
}

/**
 * 프로젝트 줄(시안 ㉙-u의 .qrow): 첫 관련 앱 아이콘(없으면 프로젝트 이름 첫 글자) · 이름 · 관련 앱의 플랫폼과 출시 캡슐.
 * 확인됨 캡슐은 GitHub·콘솔 확인(2단계) 뒤에 붙인다
 */
function ProjectEditRow({
  project,
  onClick,
}: {
  project: Project;
  onClick: () => void;
}) {
  const platforms = [
    ...new Set(project.relatedApps.map((app) => app.appPlatform)),
  ];
  const released = project.relatedApps.some((app) => app.released);
  return (
    <ListRow
      media={
        <AppIcon
          app={{
            name: project.name,
            iconUrl: project.relatedApps[0]?.iconUrl ?? null,
          }}
        />
      }
      title={project.name}
      subtitle={
        (platforms.length > 0 || released) && (
          <span className="mt-0.5 flex gap-1.5">
            {platforms.map((platform) => (
              <Badge key={platform} variant="muted" size="sm">
                {PLATFORM_LABEL[platform]}
              </Badge>
            ))}
            {released && (
              <Badge variant="mint" size="sm">
                출시
              </Badge>
            )}
          </span>
        )
      }
      trailing={<Icon name="chevronRight" className="size-4" />}
      onClick={onClick}
    />
  );
}

/** 불러오는 동안의 프로젝트 줄(ProjectEditRow와 같은 높이). 있을 때만인 캡슐은 뺀다 */
function ProjectEditRowSkeleton() {
  return (
    <div aria-hidden className="flex min-h-11 items-center gap-3 px-4 py-2">
      <Skeleton className="size-[34px] shrink-0 rounded-[9px]" />
      <TextSkeleton variant="bodyLarge" className="w-36" />
    </div>
  );
}
