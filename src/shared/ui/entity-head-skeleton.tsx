import { Skeleton, TextSkeleton } from '@dearby/design-system';

/** 프로그램 · 조직 화면을 불러오는 동안의 머리 모양: 배너 · 로고 · 이름 · 줄 둘 · 개수 줄 */
export function EntityHeadSkeleton() {
  return (
    <div aria-hidden>
      <Skeleton className="h-[180px] rounded-xl" />
      <div className="-mt-10 px-4">
        <Skeleton className="size-[76px] rounded-[18px] border-4 border-background" />
      </div>
      <TextSkeleton variant="title" className="mt-3 w-2/3" />
      <TextSkeleton variant="body" className="mt-2 w-1/3" />
      <TextSkeleton variant="caption" className="mt-3 w-1/2" />
    </div>
  );
}
