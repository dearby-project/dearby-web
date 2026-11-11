'use client';

import { ItemGroup, Skeleton, TextSkeleton } from '@dearby/design-system';

// 프로젝트 행·상세의 불러오는 동안 모양. 그 화면으로 가는 동안(AppShell의 도착 화면)도 쓰고 홈의 첫 JS에 실리니 행·상세와 다른 파일에 둔다

/** 불러오는 동안의 프로젝트 행(ProjectRow와 같은 높이·간격). 있을 때만인 앱 아이콘·저장소 수는 뺀다 */
export function ProjectRowSkeleton() {
  return (
    <div aria-hidden className="flex flex-col py-3">
      <TextSkeleton variant="innerTitle" className="w-40" />
      <TextSkeleton variant="caption" className="w-28" />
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
