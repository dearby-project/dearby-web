'use client';

import {
  Button,
  QueueCard,
  QueueCardSkeleton,
  Svg,
} from '@dearby/design-system';

// 시안 틀 ②의 대기열 카드 왼쪽 그림(반짝이, SVG 원문). 디자인 시스템 아이콘 목록에 없다
const SPARKLE =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1-5.1-1.9 5.1-1.9z"/><path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/></svg>';

/**
 * 홈 맨 위의 오늘의 맞춤 대기열 카드(디자인 시스템 QueueCard). 로그인했으면 커버 더미와 본 수(시안 틀 ①)이고 누르면 대기열이 열린다.
 * 로그인하지 않았으면 로그인 안내(틀 ②): 커버 자리에 청록 타일, 오른쪽에 로그인 버튼 모양. 카드 전체가 버튼이라 어디를 눌러도 로그인 시트가 열린다.
 * 로그인 상태를 되찾는 동안은 스켈레톤
 */
export function QueueEntry({
  status,
  covers,
  seen,
  total,
  onOpen,
  onLogin,
}: {
  status: 'loading' | 'signedIn' | 'signedOut';
  covers: string[];
  seen: number;
  total: number;
  onOpen: () => void;
  onLogin: () => void;
}) {
  if (status === 'loading') return <QueueCardSkeleton />;
  if (status === 'signedIn')
    return (
      <QueueCard
        covers={covers}
        sub={`프로그램 ${total}개 중 ${seen}개 봤어요`}
        onClick={onOpen}
      />
    );
  return (
    <QueueCard
      covers={[]}
      sub="나에게 맞는 활동을 골라 드려요"
      onClick={onLogin}
    >
      <span className="grid h-11 w-[34px] shrink-0 place-items-center rounded-sm border-2 border-white bg-primary text-primary-foreground shadow-[0_1px_3px_rgba(0,0,0,.12)] dark:border-white/8 [&_svg]:size-[18px]">
        <Svg src={SPARKLE} />
      </span>
      <QueueCard.Text />
      <Button asChild size="sm" className="ml-auto">
        <span>로그인</span>
      </Button>
    </QueueCard>
  );
}
