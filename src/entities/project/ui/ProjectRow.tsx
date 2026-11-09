'use client';

import Link from 'next/link';
import { Icon, Text, TextSkeleton } from '@dearby/design-system';
import { startNavigation } from '@/shared/lib';
import { period } from '../lib/label';
import type { Project } from '../model/types';
import { AppIcon } from './RelatedAppRow';

/** 행 오른쪽에 보이는 관련 앱 아이콘 수(시안 ㉙-u0) */
const MAX_APP_ICONS = 3;

/**
 * 프로젝트 행(시안 ㉙-u0): 이름·작업 기간, 오른쪽에 관련 앱 아이콘 3개까지(없으면 이름 첫 글자)와 GitHub 저장소 수.
 * 누르면 프로젝트 상세로 간다. 상세는 동적 경로라 Next가 기본으로는 미리 받지 않아 누를 때마다 서버를 다녀오므로,
 * 행이 보이면 상세 전체를 미리 받는다(prefetch, #50). 상세의 데이터는 화면에서 따로 불러와 미리 받는 내용에는 없다
 */
export function ProjectRow({ project }: { project: Project }) {
  const repositories = project.gitHubRepositories.length;
  return (
    <Link
      href={`/projects/${project.id}`}
      prefetch
      onNavigate={() => startNavigation(`/projects/${project.id}`)}
      className="flex items-center gap-2.5 py-3"
    >
      <div className="flex min-w-0 flex-1 flex-col">
        <Text variant="innerTitle" truncate>
          {project.name}
        </Text>
        <Text variant="caption" tone="muted">
          {period(project.from, project.to)}
        </Text>
      </div>
      {project.relatedApps.length > 0 && (
        <div className="flex gap-1">
          {project.relatedApps.slice(0, MAX_APP_ICONS).map((app) => (
            <AppIcon key={app.url} app={app} size="sm" />
          ))}
        </div>
      )}
      {repositories > 0 && (
        <Text
          variant="caption"
          tone="muted"
          className="inline-flex items-center gap-0.5 [&_svg]:size-[13px]"
        >
          {/* 역할 없는 요소의 aria-label은 ARIA 1.2에서 금지라, 읽을 이름은 화면에 안 보이는 글자 한 덩이로 둔다 */}
          <Icon name="github" />
          <span aria-hidden>{repositories}</span>
          <span className="sr-only">GitHub 저장소 {repositories}개</span>
        </Text>
      )}
      <Icon
        name="chevronRight"
        className="size-[13px] shrink-0 text-muted-foreground"
      />
    </Link>
  );
}

/** 불러오는 동안의 프로젝트 행(ProjectRow와 같은 높이·간격). 있을 때만인 앱 아이콘·저장소 수는 뺀다 */
export function ProjectRowSkeleton() {
  return (
    <div aria-hidden className="flex flex-col py-3">
      <TextSkeleton variant="innerTitle" className="w-40" />
      <TextSkeleton variant="caption" className="w-28" />
    </div>
  );
}
