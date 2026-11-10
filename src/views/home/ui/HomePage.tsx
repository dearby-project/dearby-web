'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Wordmark, type Activity } from '@dearby/design-system';
import {
  ACTIVITIES,
  MY_ACTIVITIES,
  NOW,
  openActivities,
  selectActivity,
  sortMyActivities,
  upcomingActivities,
  useActivitySelection,
  type ActivitySelection,
} from '@/entities/activity';
import { useSession } from '@/entities/session';
import { openLogin } from '@/features/auth';
import {
  MatchQueueModal,
  openQueue,
  QUEUE_TOTAL,
  useMatchQueue,
} from '@/features/match-queue';
import { startNavigation, useMediaQuery, WIDE_QUERY } from '@/shared/lib';
import { AppShell } from '@/widgets/app-shell';
import { DetailPane } from './DetailPane';
import { QueueEntry } from './QueueEntry';
import { FeedSection, MyActivities, SeeAll } from './sections';

// 대기열 카드의 커버 더미(시안 틀 ①)
const QUEUE_COVERS = [
  '/img/cover-22.jpg',
  '/img/cover-13.jpg',
  '/img/cover-42.jpg',
];

const byId = (id: string) => ACTIVITIES.find((a) => a.id === id);

/**
 * 홈(#83, 흐름은 docs/flows/home.md). 좁은 화면은 시안 틀 ①의 한 열:
 * 맞춤 대기열 카드 → 내 활동 → 지원할 수 있는 활동 → 모집 예정인 활동(없으면 숨김) → 발견에서 모두 보기.
 * 넓은 화면(md, 768 이상. 시안 ⑮ · ⑱과 같은 규칙)은 두 칸이다: 왼쪽 = 대기열 카드 + 내 활동, 오른쪽 = 모집 목록 둘과 모두 보기.
 * 칸은 이등분 · 열 사이 48 · 구분선 없이 따로 스크롤한다. 같은 DOM을 CSS로만 나눠, 서버가 그린 것과 브라우저가 그린 것이 폭에 따라 달라지지 않는다.
 * 행을 누르면 넓은 화면은 반대쪽 칸에 상세(DetailPane), 좁은 화면은 상세 화면(/activities/{id})으로 간다.
 * 로그인하지 않았거나 내 활동이 없으면 틀 ②(대기열 카드는 로그인 안내, "담은 활동이 없어요")이고 넓은 화면에서는 왼쪽 칸에 온다.
 * 데이터는 예시(entities/activity의 sample)이고 정렬은 그 날짜로 계산한다
 */
export function HomePage() {
  const router = useRouter();
  const status = useSession((state) => state.status);
  const wide = useMediaQuery(WIDE_QUERY);
  const selection = useActivitySelection((state) => state.selection);
  const seen = useMatchQueue((state) => state.seen);
  const [closing, setClosing] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const mine = status === 'signedIn' ? sortMyActivities(MY_ACTIVITIES) : [];
  const myItems = mine.flatMap((m) => {
    const activity = byId(m.activityId);
    return activity ? [{ activity, mine: m }] : [];
  });
  const open = openActivities(ACTIVITIES, NOW);
  const upcoming = upcomingActivities(ACTIVITIES, NOW);
  const selected = selection ? byId(selection.id) : undefined;

  // 좁은 화면에 고른 활동이 남아 있으면(상세 화면에서 뒤로 온 것) 지운다. 넓은 화면은 그 행이 보이게만 한다
  useEffect(() => {
    if (!matchMedia(WIDE_QUERY).matches) selectActivity(null);
    else
      rootRef.current
        ?.querySelector('[aria-current="true"]')
        ?.scrollIntoView({ block: 'nearest' });
  }, []);

  // 넓은 화면에서 상세를 보다가 좁히면(접으면) 상세가 화면 위에 쌓인다(시안 "접는 기기": 접으면 상세가 스택 위로)
  const wasWide = useRef(wide);
  useEffect(() => {
    if (wasWide.current && !wide && selection) {
      const href = `/activities/${selection.id}`;
      startNavigation(href);
      router.push(href);
    }
    wasWide.current = wide;
  }, [wide, selection, router]);

  const select = (from: ActivitySelection['from']) => (row: Activity) => {
    setClosing(false);
    selectActivity({ id: row.id, from });
    if (matchMedia(WIDE_QUERY).matches) return;
    const href = `/activities/${row.id}`;
    startNavigation(href);
    router.push(href);
  };
  // 닫으면 그 칸이 원래 목록으로 돌아오고 초점은 고른 행으로 간다
  const closed = () => {
    const row = rootRef.current?.querySelector<HTMLElement>(
      '[aria-current="true"]',
    );
    selectActivity(null);
    setClosing(false);
    row?.focus({ preventScroll: true });
  };
  const detail = (side: 'left' | 'right') =>
    selected &&
    selection &&
    (selection.from === 'mine') === (side === 'right') ? (
      <DetailPane
        side={side}
        activity={selected}
        mine={MY_ACTIVITIES.find((m) => m.activityId === selected.id)}
        closing={closing}
        onClose={() => setClosing(true)}
        onClosed={closed}
      />
    ) : null;

  return (
    <AppShell active="home" title={<Wordmark />} split>
      <div
        ref={rootRef}
        className="md:grid md:min-h-0 md:flex-1 md:grid-cols-2 md:gap-12"
      >
        <Pane detail={detail('left')}>
          <div className="mb-4">
            <QueueEntry
              status={status}
              covers={QUEUE_COVERS}
              seen={seen}
              total={QUEUE_TOTAL}
              onOpen={openQueue}
              onLogin={() => openLogin()}
            />
          </div>
          <MyActivities
            items={myItems}
            loading={status === 'loading'}
            selectedId={selection?.from === 'mine' ? selection.id : undefined}
            onSelect={select('mine')}
          />
        </Pane>
        <Pane detail={detail('right')}>
          <div className="mt-4 md:mt-0">
            <FeedSection
              id="home-open"
              title="지원할 수 있는 활동"
              sub="마감이 가까운 순"
              activities={open}
              at={(a) => a.recruit!.to!}
              mine={mine}
              selectedId={selection?.from === 'feed' ? selection.id : undefined}
              onSelect={select('feed')}
            />
            <FeedSection
              id="home-upcoming"
              title="모집 예정인 활동"
              sub="시작이 가까운 순"
              activities={upcoming}
              at={(a) => a.recruit!.from!}
              mine={mine}
              selectedId={selection?.from === 'feed' ? selection.id : undefined}
              onSelect={select('feed')}
            />
            <SeeAll />
          </div>
        </Pane>
      </div>
      <MatchQueueModal />
    </AppShell>
  );
}

/**
 * 홈의 한 칸. 좁은 화면에서는 그냥 흐르고, 넓은 화면에서는 칸 안에서 따로 스크롤한다.
 * 행의 고른 면과 누름 덧칠이 글 자리 밖 12까지 나가므로 칸을 좌우 12 넓히고 안쪽 여백으로 글 자리를 그대로 둔다(디자인 시스템 TwoPane.List와 같은 값).
 * 아래 여백은 떠 있는 탭 막대만큼(셸의 --content-bottom). 상세가 덮는 동안 목록은 그 자리에 남되 누를 수 없다(inert)
 */
function Pane({
  detail,
  children,
}: {
  detail: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="relative md:-mx-3 md:min-h-0 md:overflow-hidden">
      <div
        inert={detail !== null}
        className="md:h-full md:overflow-y-auto md:px-3 md:pb-(--content-bottom)"
      >
        {children}
      </div>
      {detail}
    </div>
  );
}
