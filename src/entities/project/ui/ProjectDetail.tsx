'use client';

import { ListGroup, Text } from '@dearby/design-system';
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
