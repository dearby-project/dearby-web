import { Skeleton } from '@dearby/design-system';

// 다른 화면(가는 중인 화면, app/pending-screens.tsx)도 그리는 스켈레톤. 화면 파일과 따로 두어 화면 코드가 함께 실리지 않게 한다(README "구조")

/** 내 QR을 불러오는 동안: 건넬 명함 알약 · QR · 이름 자리 */
export function QrPageSkeleton() {
  return (
    <div className="flex flex-col items-center gap-[22px] pt-2">
      <Skeleton className="h-9 w-28 rounded-full" />
      <Skeleton className="size-[250px] rounded-3xl" />
      <Skeleton className="h-7 w-32" />
    </div>
  );
}

/** 받은 명함 줄을 불러오는 동안 */
export function ReceivedRowsSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton className="h-14 rounded-2xl" />
      <Skeleton className="h-14 rounded-2xl" />
    </div>
  );
}

/** 연락처 탭을 불러오는 동안: 검색 칸 · 보기 · 줄 자리 */
export function ContactsSkeleton() {
  return (
    <div className="flex flex-col gap-4 pt-2">
      <Skeleton className="h-11 rounded-full" />
      <Skeleton className="h-9 rounded-full" />
      <ReceivedRowsSkeleton />
    </div>
  );
}
