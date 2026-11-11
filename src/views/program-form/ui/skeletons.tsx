import { Skeleton } from '@dearby/design-system';

/** 프로그램 폼의 자리: 커버 칸과 입력 묶음 둘 */
export function ProgramFormSkeleton() {
  return (
    <div className="flex flex-col gap-6 pt-2">
      <Skeleton className="h-[180px] w-full rounded-xl" />
      <Skeleton className="h-[200px] w-full rounded-xl" />
      <Skeleton className="h-[120px] w-full rounded-xl" />
    </div>
  );
}
