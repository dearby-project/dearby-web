'use client';

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Button,
  TabBar,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TopBar,
  type NavKey,
} from '@dearby/design-system';
import {
  AuthAction,
  LoginModal,
  SignInGate,
  useSignedInNavigate,
} from '@/features/auth';
import { InquiryModal, openInquiry } from '@/features/inquiry';
import {
  clearNavigation,
  useDelayed,
  usePendingNavigation,
} from '@/shared/lib';
import { LoadingRegion } from '@/shared/ui';

// 메뉴가 가는 주소(웹 시안 "주소 규칙", 2026-11-17 계약 "QR 교환"의 다섯 탭: 홈 · 발견 · QR · 연락처 · 내 프로필)
const PATHS: Record<NavKey, string> = {
  home: '/',
  discover: '/discover',
  qr: '/qr',
  contacts: '/contacts',
  profile: '/profile',
};

/** 가는 중인 화면(#50): 그 화면의 제목 · 고른 탭 · 불러오는 동안의 모양(없으면 빈 내용) */
export type PendingScreen = {
  title: ReactNode;
  active?: NavKey;
  skeleton?: ReactNode;
};

/** 주소 → 가는 중인 화면. 화면(views)의 스켈레톤을 쓰므로 app 계층의 공급자가 준다 */
export const PendingScreens = createContext<
  (href: string) => PendingScreen | null
>(() => null);

// 이동을 시작하고 이만큼 지나도 도착하지 않을 때만 도착 화면을 그린다(#50). 미리 받은 이동(약 13ms)은 같은 프레임에 도착해
// 지연이 없어도 안 보이지만, 몇 프레임 걸리는 이동에서 스켈레톤이 잠깐 번쩍이지 않게 한다. 0.1초 안의 반응은 바로 된 것으로 느낀다
const PENDING_DELAY = 100;

// 두 칸 화면(split)의 넓은 화면 폭: 한 열의 최대 680 × 2 + 열 사이 48 + 바깥 여백 24 × 2
const SPLIT_WIDTH = 'md:max-w-[1456px]';

// 두 칸 화면에서 탭 막대가 붙는 자리(넓은 화면만, #88 사용자 결정 2026-11-10): 가운데, 또는 한쪽 칸의 가운데.
// 칸 폭은 내용 폭(화면과 1456 중 작은 쪽)에서 바깥 여백 24 × 2와 열 사이 48을 뺀 절반이고, 막대는 칸 폭을 넘지 않는다
const PANE = 'calc((min(100vw, 1456px) - 96px) / 2)';
const DOCK = {
  center: { left: '50%', width: 'min(440px, calc(100vw - 36px))' },
  left: {
    left: `calc(50% - 24px - ${PANE} / 2)`,
    width: `min(440px, ${PANE})`,
  },
  right: {
    left: `calc(50% + 24px + ${PANE} / 2)`,
    width: `min(440px, ${PANE})`,
  },
};
// 가운데에서 한쪽 칸으로 미끄러져 간다(디자인 시스템 FloatingBar와 같은 0.3초 · ease-spring).
// 동작 줄이기에서는 디자인 시스템 styles.css의 전역 규칙이 전환을 막아 바로 옮겨진다(여기서 따로 끄지 않는다)
const DOCKED =
  'md:inset-x-auto md:left-(--dock-left) md:w-(--dock-width) md:max-w-none md:-translate-x-1/2 md:transition-[left,width] md:duration-300 md:ease-spring';

/**
 * 화면 제목(머리의 h1)으로 초점을 옮긴다. 누른 버튼이 곧 사라질 때(프로필 수정 막대의 적용하기 · 되돌리기, #65)
 * 초점이 body로 떨어지지 않게 한다. 제목은 Tab 순서에 넣지 않고(tabIndex -1) 누를 수 있는 요소가 아니라 초점 테두리를 그리지 않는다
 */
export function focusScreenTitle() {
  const title = document.querySelector<HTMLElement>('[data-screen-header] h1');
  if (!title) return;
  title.tabIndex = -1;
  // 붙어 있는 머리 안이라 늘 보이지만 scroll-padding-top 76 안이라 그냥 옮기면 문서가 위로 튄다
  title.focus({ preventScroll: true });
}

// 마지막으로 그린 화면의 주소. 셸은 화면마다 새로 그려지므로 모듈에 둔다(처음 열 때는 비어 있다)
let shownPath: string | null = null;

/**
 * 웹 셸: 모든 폭에서 화면 머리와 내용을 가운데 한 열(최대 680, 안쪽 좌우 24)로 두고, 탭 막대는 아래 가운데에 떠 있다.
 * 막대는 시안 .tabs(아래 24, 좌우 18, 높이 64)를 따르고 넓은 화면에서는 440까지만 넓힌다(디자인 시스템 FloatingBar 폭).
 * 스크롤은 페이지(문서) 전체가 하고 화면 머리는 위에 붙는다. 내용이 그 아래로 지나갈 때를 위해 시안 상단 바(.mtop)의 배경을 늘 깔아 둔다
 * (맨 위에서는 바탕과 같아 보이지 않는다). 라이트는 바탕 .82에 흐림 16, 다크는 흐림 없이 바탕색이 78%부터 투명해지는 그러데이션.
 * 막대는 iOS 26 시스템 탭 막대와 같은 모양이다(좌우 · 아래 21, 높이 63, 디자인 시스템 TabBar). 막대 아래 위치(--bar-bottom)는 21과 iOS 아래 안전 영역 중 큰 값이다.
 * 휴대폰 너비(768 미만)에서 아래로 스크롤하면 막대가 고른 탭 아이콘 하나의 작은 캡슐로 줄고(숨지 않는다) 위로 스크롤하거나 맨 위로 오면 펴진다(iOS tabBarMinimizeBehavior onScrollDown). 내용은 막대 뒤로 지나가며, 마지막 줄이 가리지 않게
 * 막대 위로 32를 더 띄운다(안전 영역이 없으면 시안 .home의 아래 여백 120). 떠 있는 막대가 있으면 그 높이와 간격(64 + 12)만큼 더 띄운다.
 * 키보드로 아래쪽 칸에 초점이 가도 막대 뒤에 숨지 않게 문서(html)의 scroll-padding-bottom도 같은 값(--content-bottom)이다(#65, 위는 globals.css의 scroll-padding-top).
 * 요소의 scroll-margin은 Chrome이 textarea 초점에서 보지 않아 쓰지 않는다. 두 값은 셸이 있는 동안 :root에 둔다.
 * QR · 연락처 · 내 프로필은 로그인하지 않았으면 이동하지 않고 로그인 시트를 연다.
 * title은 화면 제목이고 홈만 워드마크(디자인 시스템 Wordmark, 높이 26의 블록 SVG 그림, 이름 "dearby")를 넘긴다.
 * back을 넘기면 제목 왼쪽에 뒤로 가기 아이콘 버튼(디자인 시스템 Button plain · icon-sm, 아이콘 back, 이름 "뒤로"는 툴팁)을 둔다(#80, 프로필 수정).
 * 어디로 가는지와 묻는 일은 화면이 정하고(onClick), 다른 화면으로 가는 동안은 그리지 않는다. 버튼 안 여백만큼 왼쪽으로 당겨 화살표가 내용 왼쪽 줄에 가깝다.
 * 화면 머리 오른쪽 끝은 모든 화면에서 같은 고정 자리다(AuthAction: 로그인했으면 설정 · 알림, 아니면 로그인).
 * actions는 그 왼쪽의 화면 액션(수정)이고 사이에 구분선을 둔다(시안 ㉗-a). active가 없으면(다른 사람 프로필·알림) 고른 메뉴가 없다.
 * 화면 액션은 버튼 하나까지다. 둘 이상이면 버튼을 모두 빼고 ⋯ 버튼 하나의 드롭다운(디자인 시스템 DropdownMenu)에 넣는다(#52 사용자 결정, 아직 그런 화면 없음).
 * 화면의 저장은 머리가 아니라 floating이다: 탭 막대 위 12에 막대와 같은 폭으로 떠 있다(프로필 수정의 변경 되돌리기 · 적용하기 막대, #65).
 * 미리 받지 못한 화면으로 가는 동안(가는 중인 주소가 PENDING_DELAY보다 오래 남으면)은 이전 화면에 멈춰 있지 않고 도착 화면의 제목 · 탭 · 스켈레톤을 그린다.
 * Suspense 대체 화면(loading.tsx)은 React가 한 번 보이면 300ms를 붙잡아 쓰지 않는다(#50).
 * split은 넓은 화면(md, 768 이상)에서 내용을 두 칸으로 쓰는 화면이다(홈, #83): 셸 높이를 화면에 맞춰 문서가 스크롤하지 않고
 * 칸마다 따로 스크롤하게 하며, 머리와 내용의 폭 제한을 두 칸 몫(칸마다 한 열의 최대 680 + 열 사이 48 + 바깥 여백 24씩 = 1456)으로 넓힌다.
 * 내용 아래 여백은 칸이 스스로 둔다. 좁은 화면에서는 다른 화면과 같다.
 * dock은 split 화면의 넓은 화면에서 탭 막대가 붙는 쪽이다: 한쪽 칸 바닥에 CTA가 있으면 막대가 반대편 칸의 가운데로 옮겨 가고(left · right),
 * 없으면 가운데(center, 기본)다. split이 아닌 화면과 좁은 화면의 막대는 그대로다.
 * header는 화면 머리 줄 위에 겹쳐 놓는 것이다(홈 두 칸의 상세 닫기: 머리 줄 높이에서 상세가 뜬 칸의 왼쪽 끝). 자리는 넘기는 쪽이 머리 상자 기준으로 잡는다.
 */
export function AppShell({
  active,
  title,
  back,
  actions,
  floating,
  split,
  dock = 'center',
  header,
  children,
}: {
  active?: NavKey;
  title: ReactNode;
  back?: { onClick: () => void; disabled?: boolean };
  actions?: ReactNode;
  floating?: ReactNode;
  split?: boolean;
  dock?: keyof typeof DOCK;
  header?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const navigate = useSignedInNavigate();
  const screenOf = useContext(PendingScreens);
  const href = usePendingNavigation((state) => state.href);
  const waiting = useDelayed(href !== null && href !== pathname, PENDING_DELAY);
  const pending = waiting && href ? screenOf(href) : null;
  // 휴대폰 너비에서 아래로 스크롤하는 동안 탭 막대를 줄인다
  const [minimized, setMinimized] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - last;
      last = y;
      if (!matchMedia('(max-width: 767px)').matches || y < 24)
        setMinimized(false);
      else if (delta > 6) setMinimized(true);
      else if (delta < -6) setMinimized(false);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  // 화면마다 셸을 새로 그리므로, 셸이 그려졌다는 것은 도착했다는 뜻이다
  useEffect(clearNavigation, [pathname]);
  // 다른 주소로 이동하면 초점을 새 화면의 제목으로 옮긴다(안 옮기면 눌렀던 탭이 사라지며 초점이 body로 떨어져 화면 읽기가 새 화면을 알리지 못한다).
  // 처음 열 때와 같은 주소에서 셸이 다시 그려질 때(불러온 뒤 같은 화면)는 건드리지 않는다.
  // 화면은 그대로 두고 주소만 바뀐 것(홈의 두 칸 상세처럼 그 자리에서 연 상세, shared/lib의 pushInPlace)도 건드리지 않는다: 셸이 그대로면 같은 화면이다
  const drawn = useRef(false);
  useEffect(() => {
    if (!drawn.current && shownPath !== null && shownPath !== pathname)
      focusScreenTitle();
    drawn.current = true;
    shownPath = pathname;
  }, [pathname]);
  // 탭은 링크(Next Link)라 새 탭에서 열기 · 링크 목록이 되고, 미리 받기도 Link가 한다. 평범한 클릭은 막고 직접 이동한다:
  // 로그인해야 하는 경로는 로그인 시트를 먼저 열고, 가는 중 화면(#50)을 위해 이동을 알려야 하기 때문이다. 수정 키 클릭은 DS가 브라우저에 맡긴다
  const go = (key: NavKey, event: MouseEvent<HTMLElement>) => {
    event.preventDefault();
    void navigate(PATHS[key]);
  };
  return (
    <div
      className={`flex min-h-dvh flex-col ${split ? 'md:h-dvh' : ''} [:root:has(&)]:scroll-pb-(--content-bottom) [:root:has(&)]:[--bar-bottom:max(21px,env(safe-area-inset-bottom))] ${floating && !pending ? '[:root:has(&)]:[--content-bottom:calc(var(--bar-bottom)+172px)]' : '[:root:has(&)]:[--content-bottom:calc(var(--bar-bottom)+96px)]'}`}
    >
      <div
        data-screen-header
        // 화면이 바뀌어도 머리 · 탭 막대는 같은 자리에 있는 것으로 다룬다(View Transitions 이름, 이동 때 깜빡이지 않게)
        style={{ viewTransitionName: 'screen-header' }}
        className={`sticky top-0 z-20 [&_h1]:outline-none mx-auto w-full max-w-[680px] ${split ? SPLIT_WIDTH : ''} bg-background/82 backdrop-blur-[16px] dark:bg-transparent dark:bg-linear-to-b dark:from-background dark:from-78% dark:to-transparent dark:backdrop-blur-none`}
      >
        <TopBar
          title={pending ? pending.title : title}
          right={
            <div className="flex items-center gap-3">
              {actions && !pending && (
                <>
                  {/* 액션이 그릴 것이 없으면(로그인해야 보이는 ⋯ 등) 구분선도 숨긴다 */}
                  <div className="peer flex items-center gap-3 empty:hidden">
                    {actions}
                  </div>
                  <span
                    aria-hidden
                    className="h-5 w-px bg-border peer-empty:hidden"
                  />
                </>
              )}
              <AuthAction />
            </div>
          }
        >
          {back && !pending && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="plain"
                  size="icon-sm"
                  icon="back"
                  aria-label="뒤로"
                  className="-ml-3 mr-1"
                  disabled={back.disabled}
                  onClick={back.onClick}
                />
              </TooltipTrigger>
              <TooltipContent>뒤로</TooltipContent>
            </Tooltip>
          )}
          <TopBar.Title />
          <TopBar.Actions />
        </TopBar>
        {!pending && header}
      </div>
      <main
        className={`mx-auto flex w-full max-w-[680px] flex-1 flex-col px-6 pb-(--content-bottom) ${split ? `${SPLIT_WIDTH} md:min-h-0 md:pb-0` : ''}`}
      >
        {pending && <LoadingRegion loading>{pending.skeleton}</LoadingRegion>}
        {/* 가는 동안 지금 화면은 숨기기만 한다(입력 같은 상태가 남게 내리지 않는다) */}
        <div className={pending ? 'hidden' : 'contents'}>
          <SignInGate>{children}</SignInGate>
        </div>
      </main>
      <div
        // 다른 화면으로 가는 동안(pending)은 도착 화면의 것이라 두 칸 자리(split · dock)를 쓰지 않고 가운데에 둔다
        className={`fixed inset-x-[21px] bottom-(--bar-bottom) z-30 mx-auto flex max-w-[440px] flex-col gap-3 ${split && !pending ? DOCKED : ''}`}
        style={
          split && !pending
            ? ({
                '--dock-left': DOCK[dock].left,
                '--dock-width': DOCK[dock].width,
              } as CSSProperties)
            : undefined
        }
      >
        {/* 떠 있는 버튼은 지금 화면 것이라 다른 화면으로 가는 동안은 그리지 않는다 */}
        {!pending && floating}
        <nav aria-label="탐색" style={{ viewTransitionName: 'tab-bar' }}>
          {/* 고른 탭이 없으면 TabBar는 민트 면을 그리지 않는다 */}
          <TabBar
            active={(pending ? pending.active : active) as NavKey}
            hrefs={PATHS}
            linkAs={Link}
            onNavigate={go}
            minimized={minimized}
            onExpand={() => setMinimized(false)}
          />
        </nav>
      </div>
      <LoginModal onInquiry={openInquiry} />
      <InquiryModal />
    </div>
  );
}
