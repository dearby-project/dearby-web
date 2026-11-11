import {
  ScheduleCardSkeleton,
  Skeleton,
  TextSkeleton,
} from '@dearby/design-system';

/** 활동 상세를 불러오는 동안의 모양: 커버 · 종류 · 이름 · 메타 줄 · 일정 카드 */
export function ActivityDetailSkeleton() {
  return (
    <div aria-hidden>
      <Skeleton className="h-[260px] rounded-xl" />
      <div className="mt-5 flex flex-col gap-2">
        <Skeleton className="h-3 w-10" />
        <TextSkeleton variant="caption" className="w-1/2" />
        <TextSkeleton variant="section" className="w-3/4" />
      </div>
      <div className="mt-3 flex flex-col gap-2">
        <TextSkeleton variant="caption" className="w-2/3" />
        <TextSkeleton variant="caption" className="w-1/2" />
      </div>
      <div className="mt-7">
        <ScheduleCardSkeleton items={3} />
      </div>
    </div>
  );
}
