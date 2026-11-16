'use client';

import {
  Avatar,
  Button,
  ItemGroup,
  ListRow,
  Text,
  toast,
} from '@dearby/design-system';
import {
  useMyBlocks,
  useUnblockUser,
  type BlockedUser,
} from '@/entities/block';
import { errorMessage } from '@/shared/api';
import { rescueFocusSoon } from '@/shared/lib';
import { LoadError, LoadingRegion } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';
import { BlockedUsersSkeleton } from './skeletons';

/** 차단한 날(서울) */
const blockedOn = (iso: string) =>
  new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(iso));

/**
 * 차단한 사람(/settings/blocks, GET /v1/blocks/me): 최근에 차단한 순. 줄마다 사진 · 이름 · @핸들 · 차단한 날과 "풀기"(묻지 않고 바로, DELETE /v1/blocks/{handle}).
 * 풀면 목록에서 빠지고 다시 명함을 주고받고 참가자 목록에서 서로 보인다. 탈퇴한 사람은 서버가 뺀다. 차단은 프로필 · 받은 명함 · 참가자 목록의 ⋯에서 한다
 */
export function BlockedUsersPage() {
  const blocks = useMyBlocks();
  const unblock = useUnblockUser();
  const lift = (user: BlockedUser) =>
    unblock.mutate(user.handle, {
      onSuccess: () => {
        toast(`${user.name}님의 차단을 풀었어요`);
        // 그 줄이 빠져 누른 버튼이 사라진다
        rescueFocusSoon();
      },
      onError: (error) =>
        toast.error(errorMessage(error, '풀지 못했어요. 다시 시도해 주세요')),
    });
  return (
    <AppShell active="profile" title="차단한 사람">
      <LoadingRegion loading={!blocks.data && !blocks.isError}>
        {blocks.isError && !blocks.data ? (
          <LoadError
            message="차단한 사람을 불러오지 못했어요"
            onRetry={() => void blocks.refetch()}
          />
        ) : !blocks.data ? (
          <BlockedUsersSkeleton />
        ) : (
          <div className="flex flex-col gap-4 pt-2">
            <Text as="p" variant="body" tone="muted">
              차단한 사람과는 서로 명함을 주고받을 수 없고, 참가자 목록에서 서로
              보이지 않아요. 상대에게는 알리지 않아요
            </Text>
            {blocks.data.length === 0 ? (
              <Text
                as="p"
                variant="body"
                tone="muted"
                className="px-1 py-6 text-center"
              >
                차단한 사람이 없어요
              </Text>
            ) : (
              <ItemGroup aria-label="차단한 사람">
                {blocks.data.map((user) => (
                  <ListRow
                    key={user.handle}
                    media={
                      <Avatar
                        size="sm"
                        src={user.imageUrl ?? undefined}
                        fallback={Array.from(user.name)[0] ?? ''}
                      />
                    }
                    title={user.name}
                    subtitle={`@${user.handle} · ${blockedOn(user.blockedAt)} 차단`}
                    trailing={
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={
                          unblock.isPending && unblock.variables === user.handle
                        }
                        aria-label={`${user.name} 차단 풀기`}
                        onClick={() => lift(user)}
                      >
                        풀기
                      </Button>
                    }
                  />
                ))}
              </ItemGroup>
            )}
          </div>
        )}
      </LoadingRegion>
    </AppShell>
  );
}
