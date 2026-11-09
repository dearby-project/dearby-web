'use client';

import {
  AvatarFallback,
  AvatarImage,
  AvatarRoot,
  Icon,
  Text,
  TextSkeleton,
} from '@dearby/design-system';
import type { Project } from '../model/types';

const month = (yearMonth: string) => {
  const [year, value] = yearMonth.split('-').map(Number);
  return { year, label: `${value}월` };
};

/** 작업 기간: 2025년 3월 ~ 진행 중, 같은 해면 끝의 연도를 뺀다(2025년 9월 ~ 11월) */
function period(from: string, to: string | null) {
  const start = month(from);
  const startLabel = `${start.year}년 ${start.label}`;
  if (!to) return `${startLabel} ~ 진행 중`;
  if (to === from) return startLabel;
  const end = month(to);
  return `${startLabel} ~ ${end.year === start.year ? '' : `${end.year}년 `}${end.label}`;
}

/**
 * 프로젝트 행(시안 ㉗-i3): 이름·작업 기간, 오른쪽에 관련 앱 아이콘(없으면 이름 첫 글자)과 GitHub 저장소 수.
 * 프로젝트 상세는 아직 없어 누를 수 없다.
 */
export function ProjectRow({ project }: { project: Project }) {
  const repositories = project.gitHubRepositories.length;
  return (
    <div className="flex items-center gap-2.5 py-3">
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
          {project.relatedApps.map((app) => (
            <AvatarRoot
              key={app.url}
              className="size-[26px] shrink-0 overflow-hidden rounded-[7px]"
            >
              {app.iconUrl && (
                <AvatarImage
                  src={app.iconUrl}
                  alt=""
                  className="size-full object-cover"
                />
              )}
              <AvatarFallback className="grid size-full place-items-center bg-accent-foreground text-[12px] font-bold text-white">
                {Array.from(app.name ?? '')[0]}
              </AvatarFallback>
            </AvatarRoot>
          ))}
        </div>
      )}
      {repositories > 0 && (
        <Text
          variant="caption"
          tone="muted"
          className="inline-flex items-center gap-0.5 [&_svg]:size-[13px]"
          aria-label={`GitHub 저장소 ${repositories}개`}
        >
          <Icon name="github" />
          {repositories}
        </Text>
      )}
    </div>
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
