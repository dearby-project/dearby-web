'use client';

import { Skeleton, TextSkeleton } from '@dearby/design-system';

/** 불러오는 동안의 설정 줄(ListRow와 같은 높이): 아이콘 자리와 이름 */
export function SettingsRowSkeleton() {
  return (
    <div aria-hidden className="flex min-h-11 items-center gap-3 px-4 py-2">
      <Skeleton className="size-[22px] shrink-0 rounded-full" />
      <TextSkeleton variant="bodyLarge" className="w-32" />
    </div>
  );
}
