'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Button, Wordmark, type Activity } from '@dearby/design-system';
import {
  nowMinute,
  prefetchActivity,
  selectActivity,
  useActivitySelection,
  type ActivitySelection,
} from '@/entities/activity';
import { myRow, useMyActivities } from '@/entities/participation';
import { useSession } from '@/entities/session';
import { openLogin } from '@/features/auth';
import {
  closeQueue,
  MatchQueueModal,
  openQueue,
  QUEUE_COVERS,
  QUEUE_TOTAL,
  QueueEntry,
  useMatchQueue,
} from '@/features/match-queue';
import {
  startNavigation,
  useMediaQuery,
  useNow,
  WIDE_QUERY,
} from '@/shared/lib';
import { AppShell } from '@/widgets/app-shell';
import { DetailClose, DetailPane } from './DetailPane';
import { FeedSection, MyActivities } from './sections';

// 홈의 지원할 수 있는 활동이 처음 보여 주는 수. 더 있으면 "모두 보기"로 전체 목록(/activities)을 연다(계약 "홈의 오늘과 내 활동")
const OPEN_PREVIEW = 5;

// 개설 시작 화면(시안 ㉙-b, #122)
const OPEN_HREF = '/open';

/**
 * 홈(#83, 흐름은 docs/flows/home.md). 좁은 화면은 시안 틀 ①의 한 열:
 * 맞춤 대기열 카드 → 내 활동(GET /v1/my-activities) → 지원할 수 있는 활동(처음 몇 개와 모두 보기) → 모집 예정인 활동. 세 묶음은 늘 있고 비면 묶음마다 한 줄(#192).
 * 맞춤 대기열 카드는 내 활동이 하나도 없을 때만 둔다(계약 "맞춤 대기열의 자리": 발견 맨 위가 제자리다). 로그인하지 않았을 때의 로그인 안내 카드는 그대로다.
 * 넓은 화면(md, 768 이상. 시안 ⑮ · ⑱과 같은 규칙)은 두 칸이다: 왼쪽 = 대기열 카드(+ 내 활동), 오른쪽 = 모집 목록 둘.
 * 칸은 이등분 · 열 사이 48 · 구분선 없이 따로 스크롤한다. 같은 DOM을 CSS로만 나눠, 서버가 그린 것과 브라우저가 그린 것이 폭에 따라 달라지지 않는다.
 * 행을 누르면 넓은 화면은 반대쪽 칸에 상세(DetailPane), 좁은 화면은 상세 화면(/activities/{id})으로 간다.
 * 넓은 화면의 상세는 머리 줄의 닫기 버튼이나 골랐던 행을 다시 눌러 닫는다(#92).
 * 로그인하지 않으면 틀 ②(대기열 카드는 로그인 안내)이고 넓은 화면에서는 왼쪽 칸에 온다.
 * 모집 목록 둘은 서버의 공개 목록(GET /v1/activities)이라 로그인과 상관없이 병렬로 받고, 대기열 카드는 아직 예시 데이터다
 */
export function HomePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const status = useSession((state) => state.status);
  const wide = useMediaQuery(WIDE_QUERY);
  const selection = useActivitySelection((state) => state.selection);
  const seen = useMatchQueue((state) => state.seen);
  const [closing, setClosing] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  // 내 활동(GET /v1/my-activities, 서버가 상태 순으로 준다). 묶음은 늘 있다(#192)
  const mine = useMyActivities();
  const nowMin = nowMinute(useNow(60_000));
  const myRows = (mine.data ?? []).map((m) => myRow(m, nowMin));
  // 내 활동을 받는 동안은 있을지 몰라 카드 자리를 스켈레톤으로 잡아 두고, 하나라도 있으면 카드를 두지 않는다
  const mineLoading = status === 'signedIn' && mine.isPending;
  const queueStatus = mineLoading ? 'loading' : status;
  const showQueue = myRows.length === 0;

  // 좁은 화면에 고른 활동이 남아 있으면(상세 화면에서 뒤로 온 것) 지운다. 넓은 화면은 그 행이 보이게만 한다
  useEffect(() => {
    if (!matchMedia(WIDE_QUERY).matches) selectActivity(null);
    else
      rootRef.current
        ?.querySelector('[aria-current="true"]')
        ?.scrollIntoView({ block: 'nearest' });
  }, []);

  // 홈이 내려가면(다른 화면으로 감) 대기열을 닫힌 값으로 돌린다. 본 수와 지금 카드는 남는다
  useEffect(() => closeQueue, []);

  // 넓은 화면에서 상세를 보다가 좁히면(접으면) 상세가 화면 위에 쌓인다(시안 "접는 기기": 접으면 상세가 스택 위로)
  const wasWide = useRef(wide);
  useEffect(() => {
    if (wasWide.current && !wide && selection) {
      // 대기열이 열려 있었으면 먼저 닫는다(돌아왔을 때 열린 채 남지 않게)
      closeQueue();
      const href = `/activities/${selection.id}`;
      startNavigation(href);
      router.push(href);
    }
    wasWide.current = wide;
  }, [wide, selection, router]);

  // 닫으면 그 칸이 원래 목록으로 돌아오고 초점은 고른 행으로 간다
  const closed = () => {
    const row = rootRef.current?.querySelector<HTMLElement>(
      '[aria-current="true"]',
    );
    selectActivity(null);
    setClosing(false);
    row?.focus({ preventScroll: true });
  };
  // 닫기: 나가는 움직임이 끝나면 닫힌다. 동작 줄이기에서는 움직임이 없어(디자인 시스템의 전역 규칙) 끝났다는 알림도 오지 않으니 바로 닫는다
  const close = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) closed();
    else setClosing(true);
  };
  // 넓은 화면에서 상세가 떠 있는 그 행(같은 목록의 같은 활동)을 다시 누르면 닫기 버튼처럼 닫는다(#92). 닫히는 중에 누르면 다시 연다
  const select = (from: ActivitySelection['from'], row: Activity) => {
    const wideNow = matchMedia(WIDE_QUERY).matches;
    if (
      wideNow &&
      !closing &&
      selection?.id === row.id &&
      selection.from === from
    )
      return close();
    setClosing(false);
    selectActivity({ id: row.id, from });
    prefetchActivity(queryClient, row.id);
    if (wideNow) return;
    const href = `/activities/${row.id}`;
    startNavigation(href);
    router.push(href);
  };
  // 떠 있는 "활동 만들기"(2026-11-12 사용자 결정, extended FAB): 개설 시작(#122)으로. 로그인하지 않았으면 로그인한 뒤 그리로 간다(로그인 상태를 되찾는 중이면 기다린다)
  const openActivity = () => {
    if (status === 'loading') return;
    if (status === 'signedOut') return openLogin(OPEN_HREF);
    startNavigation(OPEN_HREF);
    router.push(OPEN_HREF);
  };
  // 상세가 뜨는 칸: 누른 행의 반대쪽
  const detailSide = selection
    ? selection.from === 'mine'
      ? 'right'
      : 'left'
    : null;
  const detail = (side: 'left' | 'right') =>
    selection && detailSide === side ? (
      <DetailPane
        side={side}
        id={selection.id}
        closing={closing}
        onClose={close}
        onClosed={closed}
      />
    ) : null;

  return (
    <AppShell
      active="home"
      // 상세가 왼쪽 칸을 덮는 동안 머리 왼쪽은 상세의 닫기 자리라 워드마크를 감춘다(넓은 화면만, 0.3초 페이드)
      title={
        <span
          className={`block transition-opacity duration-300 motion-reduce:transition-none ${detailSide === 'left' && !closing ? 'md:opacity-0' : ''}`}
        >
          <Wordmark />
        </span>
      }
      header={
        detailSide && (
          <DetailClose side={detailSide} closing={closing} onClose={close} />
        )
      }
      split
      // 개설 입구(#192): 떠 있는 "+ 활동 만들기". 좁은 화면은 셸의 떠 있는 자리(탭 막대 위 오른쪽)에 두어 셸이 내용 아래 여백을 늘린다.
      // 넓은 화면은 아래 본문의 고정 버튼(오른쪽 칸 오른쪽 아래)이다: 떠 있는 자리는 탭 막대를 따라 옮겨 가는 이동(translate) 안이라 fixed로 빠져나오지 못한다
      floating={
        <div className="flex justify-end md:hidden">
          <CreateButton onClick={openActivity} />
        </div>
      }
      // 상세 칸 바닥의 CTA를 가리지 않게 탭 막대는 상세의 반대편(누른 행이 있는 칸)으로 옮겨 간다. 닫기 시작하면 가운데로 돌아온다
      dock={
        detailSide && !closing
          ? detailSide === 'right'
            ? 'left'
            : 'right'
          : 'center'
      }
    >
      <div
        ref={rootRef}
        className="md:grid md:min-h-0 md:flex-1 md:grid-cols-2 md:gap-12"
      >
        <Pane detail={detail('left')}>
          {showQueue && (
            <div className="mb-4">
              <QueueEntry
                status={queueStatus}
                covers={QUEUE_COVERS}
                seen={seen}
                total={QUEUE_TOTAL}
                onOpen={openQueue}
                onLogin={() => openLogin()}
              />
            </div>
          )}
          <MyActivities
            rows={myRows}
            loading={status === 'loading' || mineLoading}
            selectedId={selection?.from === 'mine' ? selection.id : undefined}
            onSelect={(row) => select('mine', row)}
          />
        </Pane>
        <Pane detail={detail('right')}>
          <div className="mt-4 md:mt-0">
            <FeedSection
              id="home-open"
              title="지원할 수 있는 활동"
              sub="마감이 가까운 순"
              status="OPEN"
              preview={OPEN_PREVIEW}
              empty="아직 모집 중인 활동이 없어요"
              selectedId={selection?.from === 'feed' ? selection.id : undefined}
              onSelect={(row) => select('feed', row)}
            />
            <FeedSection
              id="home-upcoming"
              title="모집 예정인 활동"
              sub="시작이 가까운 순"
              status="UPCOMING"
              empty="아직 모집 예정인 활동이 없어요"
              selectedId={selection?.from === 'feed' ? selection.id : undefined}
              onSelect={(row) => select('feed', row)}
            />
          </div>
        </Pane>
      </div>
      {/* 넓은 화면의 활동 만들기. 상세 칸이 떠 있으면 그 바닥 CTA와 겹치지 않게 뺀다 */}
      {!detailSide && (
        <CreateButton
          className="fixed bottom-[calc(var(--bar-bottom)+4px)] right-[calc((100vw-min(100vw,1456px))/2+24px)] z-30 max-md:hidden"
          onClick={openActivity}
        />
      )}
      <MatchQueueModal />
    </AppShell>
  );
}

/** 개설 입구 "+ 활동 만들기"(2026-11-12 사용자 결정, extended FAB: 아이콘 + 글자) */
function CreateButton({
  className,
  onClick,
}: {
  className?: string;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      size="lg"
      icon="add"
      className={`h-14 rounded-full px-5 shadow-lg ${className ?? ''}`}
      onClick={onClick}
    >
      활동 만들기
    </Button>
  );
}

/**
 * 홈의 한 칸. 좁은 화면에서는 그냥 흐르고, 넓은 화면에서는 칸 안에서 따로 스크롤한다.
 * 행의 고른 면과 누름 덧칠이 글 자리 밖 12까지 나가므로 칸을 좌우 12 넓히고 안쪽 여백으로 글 자리를 그대로 둔다(디자인 시스템 TwoPane.List와 같은 값).
 * 아래 여백은 떠 있는 탭 막대만큼(셸의 --content-bottom). 스크롤바 트랙도 탭 막대 자리(막대 64 + 위 12 + 막대 아래 위치)를 비운다(#91, 시안 .scr의 트랙 여백).
 * 상세가 덮는 동안 목록은 그 자리에 남되 누를 수 없다(inert)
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
        className="md:h-full md:overflow-y-auto md:px-3 md:pb-(--content-bottom) md:[&::-webkit-scrollbar-track]:mb-[calc(var(--bar-bottom)+76px)]"
      >
        {children}
      </div>
      {detail}
    </div>
  );
}
