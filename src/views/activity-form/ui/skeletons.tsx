import { Skeleton } from '@dearby/design-system';

/** 활동 만들기 폼의 자리: 소속 줄과 입력 묶음 셋 */
export function ActivityFormSkeleton() {
  return (
    <div className="flex flex-col gap-6 pt-2">
      <Skeleton className="h-[72px] w-full rounded-xl" />
      <Skeleton className="h-[64px] w-full rounded-xl" />
      <Skeleton className="h-[120px] w-full rounded-xl" />
      <Skeleton className="h-[160px] w-full rounded-xl" />
    </div>
  );
}
