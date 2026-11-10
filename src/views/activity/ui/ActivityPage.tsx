'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ActivityDetail,
  Button,
  Empty,
  EmptyHeader,
  EmptyTitle,
} from '@dearby/design-system';
import {
  ACTIVITIES,
  ApplyButton,
  detailOf,
  MY_ACTIVITIES,
  NOW,
  useActivitySelection,
} from '@/entities/activity';
import { useSession } from '@/entities/session';
import { startNavigation, useMediaQuery, WIDE_QUERY } from '@/shared/lib';
import { AppShell } from '@/widgets/app-shell';

/**
 * 활동 상세(/activities/{id}, #83): 좁은 화면의 홈에서 행을 누르면 오는 화면이다. 디자인 시스템 ActivityDetail을 예시 데이터로 그린
 * 가장 단순한 판이고, "신청하러 가기"는 탭 막대 위에 떠 있다(셸의 floating).
 * 홈에서 골라 온 활동을 보다가 화면을 넓히면(펼치면) 그 행이 골라진 홈의 두 칸으로 돌아간다(시안 "접는 기기" 연속성).
 * 주소로 바로 연 상세는 넓은 화면에서도 이 한 열 그대로다
 */
export function ActivityPage({ id }: { id: string }) {
  const router = useRouter();
  const wide = useMediaQuery(WIDE_QUERY);
  const signedIn = useSession((state) => state.status === 'signedIn');
  const fromHome = useActivitySelection((state) => state.selection?.id === id);
  const activity = ACTIVITIES.find((a) => a.id === id);
  const mine = signedIn
    ? MY_ACTIVITIES.find((m) => m.activityId === id)
    : undefined;

  // 되돌아가기는 한 번만 부른다(효과가 다시 돌아도 이력을 두 칸 넘지 않게)
  const returned = useRef(false);
  useEffect(() => {
    if (!wide || !fromHome || returned.current) return;
    returned.current = true;
    // 홈에서 눌러 온 화면이라 바로 앞 이력이 홈이다. 되돌아가야 넓힘과 좁힘을 되풀이해도 이력이 쌓이지 않는다
    router.back();
  }, [wide, fromHome, router]);

  return (
    <AppShell
      active="home"
      title="활동"
      back={{
        // 홈에서 왔으면 보던 자리로 돌아가고, 주소로 바로 열었으면 홈으로 간다
        onClick: () => {
          if (fromHome) return router.back();
          startNavigation('/');
          router.push('/');
        },
      }}
      floating={activity && <ApplyButton url={activity.applyUrl} />}
    >
      {activity ? (
        <ActivityDetail d={detailOf(activity, mine, NOW)} />
      ) : (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>활동을 찾을 수 없어요</EmptyTitle>
          </EmptyHeader>
          <Button asChild variant="mint">
            <Link href="/" onNavigate={() => startNavigation('/')}>
              홈으로
            </Link>
          </Button>
        </Empty>
      )}
    </AppShell>
  );
}
