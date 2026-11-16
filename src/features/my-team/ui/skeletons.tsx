import { Skeleton } from '@dearby/design-system';

/** 팀 화면의 자리. 그 화면으로 가는 동안(AppShell의 도착 화면)도 쓴다 */
export function TeamScreenSkeleton() {
  return (
    <div className="flex flex-col gap-4 pt-2">
      <Skeleton className="h-8 w-40 rounded-md" />
      <Skeleton className="h-[160px] w-full rounded-xl" />
    </div>
  );
}
