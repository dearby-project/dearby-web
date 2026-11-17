import { ListGroup, Skeleton, TextSkeleton } from '@dearby/design-system';
import type { IdentityProvider } from '@/entities/identity';

// 설정 화면들의 불러오는 동안 모양. 그 화면으로 가는 동안(AppShell의 도착 화면)도 쓰고 홈의 첫 JS에 실리니 화면과 다른 파일에 둔다

/** 연결된 로그인의 제공자(로그인 시트와 같은 순서). 불러오는 동안 줄 수도 이것을 따른다 */
export const PROVIDERS: readonly IdentityProvider[] = [
  'apple',
  'google',
  'discord',
];

/** 불러오는 동안의 설정 줄(ListRow와 같은 높이): 아이콘 자리와 이름 */
export function SettingsRowSkeleton() {
  return (
    <div aria-hidden className="flex min-h-11 items-center gap-3 px-4 py-2">
      <Skeleton className="size-[22px] shrink-0 rounded-full" />
      <TextSkeleton variant="bodyLarge" className="w-32" />
    </div>
  );
}

/** 불러오는 동안의 사진·이름 카드. 이 화면으로 가는 동안(AppShell의 도착 화면)도 쓴다 */
export function ProfileCardSkeleton() {
  return (
    <div
      aria-hidden
      className="flex items-center gap-3.5 rounded-md bg-card dark:bg-transparent dark:border dark:border-border p-3.5"
    >
      <Skeleton className="size-14 shrink-0 rounded-full" />
      <div className="flex flex-col gap-1">
        <TextSkeleton variant="rowTitle" className="w-24" />
        <TextSkeleton variant="caption" className="w-16" />
      </div>
    </div>
  );
}

/** 불러오는 동안의 연결된 로그인(제공자마다 한 줄) */
export function LoginMethodsSkeleton() {
  return (
    <div aria-hidden>
      <ListGroup title="연결된 로그인">
        {PROVIDERS.map((provider) => (
          <SettingsRowSkeleton key={provider} />
        ))}
      </ListGroup>
    </div>
  );
}

/** 불러오는 동안의 핸들 줄 */
export function HandleRowSkeleton() {
  return (
    <div
      aria-hidden
      className="rounded-md bg-card dark:bg-transparent dark:border dark:border-border"
    >
      <SettingsRowSkeleton />
    </div>
  );
}

/** 이 화면으로 가는 동안(AppShell의 도착 화면) 그리는 모양: 핸들 줄과 연결된 로그인 */
export function AccountSettingsSkeleton() {
  return (
    <div className="flex flex-col pt-2">
      <HandleRowSkeleton />
      <LoginMethodsSkeleton />
    </div>
  );
}

/** 불러오는 동안의 차단한 사람(안내 한 줄과 목록). 이 화면으로 가는 동안(AppShell의 도착 화면)도 쓴다 */
export function BlockedUsersSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-4 pt-2">
      <TextSkeleton variant="body" className="w-64" />
      <Skeleton className="h-[128px] w-full rounded-xl" />
    </div>
  );
}

/** 불러오는 동안의 팔로우한 곳(묶음 이름과 줄들). 이 화면으로 가는 동안(AppShell의 도착 화면)도 쓴다 */
export function FollowsSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-3 pt-2">
      <TextSkeleton variant="caption" className="w-12" />
      <Skeleton className="h-[200px] w-full rounded-xl" />
    </div>
  );
}
