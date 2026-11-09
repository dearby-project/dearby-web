'use client';

import {
  ItemGroup,
  ListGroup,
  Skeleton,
  Text,
  TextSkeleton,
} from '@dearby/design-system';
import { period } from '../lib/label';
import type { Project } from '../model/types';
import { RelatedAppRow } from './RelatedAppRow';
import { RepositoryRow } from './RepositoryRow';

/**
 * 프로젝트 상세(시안 ㉙-u7): 이름 · 작업 기간 → 관련 앱 → GitHub 저장소. 없는 묶음은 뺀다.
 * 이름은 프로필 머리의 이름처럼 화면 제목 아래 h2(26/700)다
 */
export function ProjectDetail({ project }: { project: Project }) {
  return (
    <div className="pt-2">
      <Text as="h2" variant="title" className="break-words">
        {project.name}
      </Text>
      <Text variant="body" tone="muted" className="mt-1">
        {period(project.from, project.to)}
      </Text>
      {project.relatedApps.length > 0 && (
        <ListGroup title="관련 앱">
          {project.relatedApps.map((app) => (
            <RelatedAppRow key={app.url} app={app} />
          ))}
        </ListGroup>
      )}
      {project.gitHubRepositories.length > 0 && (
        <ListGroup title="GitHub 저장소">
          {project.gitHubRepositories.map((repository) => (
            <RepositoryRow key={repository.fullName} repository={repository} />
          ))}
        </ListGroup>
      )}
    </div>
  );
}

/** 불러오는 동안의 프로젝트 상세(ProjectDetail과 같은 간격): 이름·기간 두 줄과 행 두 개짜리 묶음 하나. 있을 때만인 묶음 머리·캡슐은 뺀다 */
export function ProjectDetailSkeleton() {
  return (
    <div aria-hidden className="pt-2">
      <TextSkeleton variant="title" className="w-2/3" />
      <TextSkeleton variant="body" className="mt-1 w-40" />
      <ItemGroup className="mt-10">
        {[0, 1].map((i) => (
          <div key={i} className="flex min-h-11 items-center gap-3 px-4 py-3">
            <Skeleton className="size-[34px] shrink-0 rounded-[9px]" />
            <div className="flex flex-1 flex-col">
              <TextSkeleton variant="bodyLarge" className="w-32" />
              <TextSkeleton variant="caption" className="w-24" />
            </div>
          </div>
        ))}
      </ItemGroup>
    </div>
  );
}
