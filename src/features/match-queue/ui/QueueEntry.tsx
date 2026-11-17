'use client';

import {
  Button,
  QueueCard,
  QueueCardSkeleton,
  Svg,
} from '@dearby/design-system';
import { markOf } from '@/entities/program';
import { useSession } from '@/entities/session';
import { SPARKLE_ICON } from '@/shared/ui';
import { useQueue } from '../api/queue';
import { openQueue } from '../model/store';
import type { QueueBundle } from '../model/types';

/** 커버 더미: 커버(없으면 로고)가 있는 카드 앞에서부터 세 장 */
const coversOf = (bundle: QueueBundle) =>
  [
    ...new Set(
      bundle.items.flatMap(({ program }) => {
        const src = program.cover?.url ?? markOf(program).logo;
        return src ? [src] : [];
      }),
    ),
  ].slice(0, 3);

/**
 * 오늘의 맞춤 대기열 카드(디자인 시스템 QueueCard). 발견 맨 위에 두고, 홈에는 내 활동이 하나도 없을 때만 둔다(계약 "맞춤 대기열의 자리").
 * 로그인했으면 서버의 오늘 묶음(GET /v1/discover/queue)으로 커버 더미와 본 수(시안 틀 ①)를 그리고 누르면 대기열이 열린다.
 * 받는 동안은 스켈레톤, 받지 못하면 같은 카드에 "불러오지 못했어요"이고 누르면 다시 받는다. 오늘 고른 활동이 없으면 그렇게 적고, 누르면 끝 화면(더 받기)이 열린다.
 * 로그인하지 않았으면 로그인 안내(틀 ②): 커버 자리에 청록 타일, 오른쪽에 로그인 버튼 모양. 카드 전체가 버튼이라 어디를 눌러도 로그인 시트가 열린다.
 * 로그인 상태를 되찾는 동안은 스켈레톤
 */
export function QueueEntry({
  status,
  onLogin,
}: {
  status: 'loading' | 'signedIn' | 'signedOut';
  onLogin: () => void;
}) {
  const queue = useQueue();
  const userId = useSession((state) => state.user?.id ?? null);
  if (status === 'loading') return <QueueCardSkeleton />;
  if (status === 'signedIn') {
    if (queue.isPending) return <QueueCardSkeleton />;
    if (queue.isError)
      return (
        <QueueCard
          covers={[]}
          sub="불러오지 못했어요. 눌러서 다시 시도"
          onClick={() => void queue.refetch()}
        />
      );
    const bundle = queue.data;
    return (
      <QueueCard
        covers={coversOf(bundle)}
        sub={
          bundle.totalCount === 0
            ? '오늘 고른 활동이 없어요'
            : `활동 ${bundle.totalCount}개 중 ${bundle.seen}개 봤어요`
        }
        onClick={() => openQueue(bundle, userId)}
      />
    );
  }
  return (
    <QueueCard
      covers={[]}
      sub="나에게 맞는 활동을 골라 드려요"
      onClick={onLogin}
    >
      <span className="grid h-11 w-[34px] shrink-0 place-items-center rounded-sm border-2 border-white bg-primary text-primary-foreground shadow-[0_1px_3px_rgba(0,0,0,.12)] dark:border-white/8 [&_svg]:size-[18px]">
        <Svg src={SPARKLE_ICON} />
      </span>
      <QueueCard.Text />
      <Button asChild size="sm" className="ml-auto">
        <span>로그인</span>
      </Button>
    </QueueCard>
  );
}
