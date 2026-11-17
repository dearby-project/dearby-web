'use client';

import { useEffect, useRef, type KeyboardEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Sheet,
  SheetContent,
  SheetHeader,
  Svg,
  Text,
  type Activity,
} from '@dearby/design-system';
import { QUEUE_PROGRAMS, selectActivity } from '@/entities/activity';
import { startNavigation, WIDE_QUERY } from '@/shared/lib';
import { useOpenerFocus } from '@/shared/ui';
import {
  QUEUE_SIGNAL,
  sendQueueSignal,
  SKIP_EARLY_WITHIN,
  type QueueSignal,
} from '../model/signals';
import {
  closeQueue,
  goToCard,
  QUEUE_TOTAL,
  refillQueue,
  remainingOf,
  removeCard,
  setQueueLeaving,
  setQueueSheet,
  startCards,
  useMatchQueue,
} from '../model/store';
import { FOLLOW_ICON, MORE_ICON, REASON_ICON, SKIP_ICON } from './icons';
import { ProgramCard } from './ProgramCard';
import { ProgramScreen } from './ProgramScreen';
import { QueueEnd } from './QueueEnd';
import { QueueIntro } from './QueueIntro';

// 전체 화면 모달: 디자인 시스템 Dialog(초점 가두기 · Esc · 닫으면 연 곳으로 초점)의 가운데 상자를 화면 전체로 편다.
// 바탕은 단계마다 안쪽에서 그린다(진입 화면은 뒤의 홈이 비친다). 어두운 덮개는 globals.css에서 끈다
const FULLSCREEN =
  'inset-0 left-0 top-0 h-dvh max-h-none w-screen max-w-none translate-x-0 translate-y-0 rounded-none bg-transparent shadow-none';

// 진입 화면의 바탕(시안 .qintro · .qpane .qintro · .qwait와 다크): 좁은 화면은 뒤의 홈이 비치는 반투명 그라데이션 + 흐림,
// 넓은 화면은 왼쪽 칸이 흰색에서 민트로, 오른쪽 칸은 옅은 그라데이션만
const INTRO_SURFACE =
  'bg-[linear-gradient(180deg,rgba(255,255,255,.96)_0,rgba(255,255,255,.9)_38%,rgba(210,240,238,.92)_72%,rgba(0,127,128,.22)_100%)] backdrop-blur-[6px] dark:bg-[linear-gradient(180deg,var(--glass)_0,var(--glass)_38%,rgba(210,240,238,.92)_72%,rgba(0,127,128,.22)_100%)] md:bg-[linear-gradient(180deg,#fff_0,#fff_40%,#E3F3F2_100%)] md:backdrop-blur-none dark:md:bg-[linear-gradient(180deg,var(--background)_0,var(--background)_40%,rgba(47,179,180,.16)_100%)]';
const INTRO_WAIT =
  'bg-[linear-gradient(180deg,rgba(255,255,255,.96),rgba(227,243,242,.96))] dark:bg-[linear-gradient(180deg,var(--glass),rgba(227,243,242,.96))]';

/**
 * 맞춤 대기열(시안 "맞춤 대기열" ㉒-0 → ㉒ → ㉒-b, 흐름은 docs/flows/home.md). 홈 위에 전체 화면 모달로 뜬다.
 * 좁은 화면은 한 칸, 넓은 화면(md)은 두 칸 전체를 덮어 왼쪽 = 카드와 행동 줄, 오른쪽 = 지금 카드의 프로그램 화면이다(㉒-F).
 * 카드는 세로 9:16이고 쇼츠처럼 한 장씩 위아래로 넘긴다(계약 "맞춤 대기열 화면"): 카드 자리가 세로 스냅 스크롤이라 터치로 쓸어 넘기기 · 마우스 휠 · 화살표 키가
 * 모두 같은 스크롤이다. 마지막 카드 아래 한 장이 끝 화면이고, 위로 되돌아가 지난 카드를 다시 볼 수 있다. 시간이 지나 저절로 넘어가지는 않는다.
 * 관심 없음 · 덜 보기 · 숨기기는 카드가 위로 날아가며 목록에서 빠지고 그 자리에 다음 카드가 온다. 팔로우와 건너뛰기는 다음 카드로 넘긴다.
 * 좁은 화면에서 카드나 ⓘ를 누르면 프로그램 화면이 시트로 올라온다.
 * 프로그램 화면의 "모집 중" 행을 누르면 대기열을 닫고 그 활동의 상세로 간다: 넓은 화면은 이동 없이 홈의 두 칸 상세가 바로 뜨고, 좁은 화면은 /activities/{id}.
 * 키보드: Esc는 닫기. 아래 · 오른쪽 화살표와 PageDown은 다음 카드, 위 · 왼쪽 화살표와 PageUp은 이전 카드다(넓은 화면 오른쪽 칸에서는 스크롤, ⋯ 버튼과 메뉴에서는 메뉴의 키, 시트가 열려 있거나 누르고 있는 되풀이는 무시).
 * 진입 화면을 열면 처음 초점은 "첫 카드 보기"다. 초점은 모달 안에 머물고, 닫으면 연 곳(홈의 대기열 카드)으로, 시트를 닫으면 ⓘ나 카드로 돌아간다(useOpenerFocus).
 * 데이터와 신호 전송은 없다: 예시 프로그램과 화면 안 상태로만 움직이고, 신호는 model/signals에 이름만 있다
 */
const reducedMotion = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches;

export function MatchQueueModal() {
  const router = useRouter();
  const { open, stage, index, removed, sheet, leaving } = useMatchQueue();
  const modalFocus = useOpenerFocus();
  const sheetFocus = useOpenerFocus();
  const shownAt = useRef(0);
  const program = QUEUE_PROGRAMS[index];
  // 넘김 목록의 장: 남은 카드(QUEUE_PROGRAMS 안의 자리)와 끝 화면(QUEUE_TOTAL)
  const pages = [...remainingOf(removed), QUEUE_TOTAL];
  const page = Math.max(pages.indexOf(index), 0);
  const scrollerRef = useRef<HTMLDivElement>(null);
  // 카드 자리(스크롤)가 그려져 있는지: 카드와 끝 화면 단계
  const scrolling = open && stage !== 'intro';
  // 지금 카드에 넘김 신호를 이미 보냈는지(팔로우하고 넘기면 SKIP_EARLY · COMPLETE를 더 보내지 않는다)
  const acted = useRef<string | null>(null);

  // 카드를 보기 시작한 때(건너뛰기가 이른지 가르는 기준)
  useEffect(() => {
    if (open && stage === 'cards') shownAt.current = Date.now();
  }, [open, stage, index]);

  // 누른 버튼이 단계가 바뀌며 사라지면(첫 카드 보기, 마지막 장의 행동 줄) 초점을 닫기로 옮겨 모달 안에 둔다
  const contentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const content = contentRef.current;
    if (open && content && !content.querySelector('button:focus'))
      (
        content.querySelector<HTMLElement>('[data-queue-start]') ??
        content.querySelector('button')
      )?.focus();
  }, [open, stage]);

  // 스크롤이 멈추면 보이는 장을 지금 카드로 삼는다. 아래로 넘겼으면 떠난 카드에 SKIP_EARLY(본 지 3초 안) · COMPLETE를 남긴다.
  // 위로 되돌아갈 때는 남기지 않는다. 스와이프 · 휠 · 화살표 · 건너뛰기가 모두 이 길로 온다
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scrolling || !scroller) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const settle = () => {
      clearTimeout(timer);
      if (!scroller.clientHeight) return;
      const state = useMatchQueue.getState();
      if (state.leaving) return;
      const list = [...remainingOf(state.removed), QUEUE_TOTAL];
      const at = Math.round(scroller.scrollTop / scroller.clientHeight);
      const next = list[Math.min(Math.max(at, 0), list.length - 1)];
      if (next === state.index) return;
      const left = QUEUE_PROGRAMS[state.index];
      if (next > state.index && left && acted.current !== left.id)
        sendQueueSignal(
          Date.now() - shownAt.current < SKIP_EARLY_WITHIN
            ? QUEUE_SIGNAL.SKIP_EARLY
            : QUEUE_SIGNAL.COMPLETE,
          left.id,
        );
      acted.current = null;
      goToCard(next);
    };
    // scrollend가 없는 브라우저는 스크롤이 0.12초 멈추면 멈춘 것으로 본다
    const onScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(settle, 120);
    };
    scroller.addEventListener('scroll', onScroll, { passive: true });
    scroller.addEventListener('scrollend', settle);
    return () => {
      clearTimeout(timer);
      scroller.removeEventListener('scroll', onScroll);
      scroller.removeEventListener('scrollend', settle);
    };
  }, [scrolling]);

  // 스크롤 밖에서 카드가 바뀌면(다시 열기, 더 받기) 그 장으로 바로 옮긴다. 한 장 차이(키 · 단추)만 부드럽게 넘긴다.
  // 카드를 빼면 다음 카드가 같은 장으로 올라와 스크롤은 그대로다
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!open || !scroller) return;
    const top = page * scroller.clientHeight;
    const gap = Math.abs(scroller.scrollTop - top);
    if (gap < 2) return;
    scroller.scrollTo({
      top,
      behavior:
        gap <= scroller.clientHeight * 1.01 && !reducedMotion()
          ? 'smooth'
          : 'instant',
    });
  }, [open, stage, page]);

  // 지금 카드가 바뀌어 초점이 있던 곳이 지난 장(inert)이 되면 지금 카드로 옮겨 키보드가 계속 듣게 한다
  useEffect(() => {
    const content = contentRef.current;
    if (!open || !content) return;
    const active = document.activeElement;
    if (active && content.contains(active) && !active.closest('[inert]'))
      return;
    content
      .querySelector<HTMLElement>('[data-queue-current] article')
      ?.focus({ preventScroll: true });
  }, [open, index]);

  // 마우스 휠 · 트랙패드: 스냅 스크롤에 맡기면 한 눈금(약 100px)은 제자리로 되돌아가고 트랙패드의 관성은 여러 장을 건너뛴다.
  // 그래서 휠은 직접 받아 한 번 굴릴 때(휠 이벤트가 0.2초 넘게 끊기기 전까지) 한 장만 넘긴다
  const stepRef = useRef<(delta: number) => void>(undefined);
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scrolling || !scroller) return;
    let lastAt = 0;
    let locked = false;
    let sum = 0;
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      event.preventDefault();
      const now = event.timeStamp;
      if (now - lastAt > 200) {
        locked = false;
        sum = 0;
      }
      lastAt = now;
      if (locked) return;
      sum += event.deltaY;
      if (Math.abs(sum) < 30) return;
      locked = true;
      stepRef.current?.(Math.sign(sum));
    };
    scroller.addEventListener('wheel', onWheel, { passive: false });
    return () => scroller.removeEventListener('wheel', onWheel);
  }, [scrolling]);

  // 한 장 위아래로 넘긴다(건너뛰기 단추 · 화살표 키 · 휠). 신호는 스크롤이 멈출 때 남긴다
  const step = (delta: number) => {
    const scroller = scrollerRef.current;
    if (!scroller || leaving) return;
    const to = Math.min(Math.max(page + delta, 0), pages.length - 1);
    scroller.scrollTo({
      top: to * scroller.clientHeight,
      behavior: reducedMotion() ? 'instant' : 'smooth',
    });
  };
  useEffect(() => {
    stepRef.current = step;
  });
  const skip = () => step(1);
  const follow = () => {
    if (!program || leaving) return;
    sendQueueSignal(QUEUE_SIGNAL.LIKE, program.id);
    acted.current = program.id;
    step(1);
  };
  // 카드를 뺀다: 위로 날아간 뒤 목록에서 빠지고 그 자리에 다음 카드. 동작 줄이기면 바로 뺀다
  const leave = (signal: QueueSignal) => {
    if (!program || leaving) return;
    sendQueueSignal(signal, program.id);
    if (reducedMotion()) removeCard();
    else setQueueLeaving(true);
  };
  const openDetail = () => {
    if (!program) return;
    sendQueueSignal(QUEUE_SIGNAL.OPEN_DETAIL, program.id);
    // 넓은 화면은 오른쪽 칸에 이미 프로그램 화면이 있다
    if (!matchMedia(WIDE_QUERY).matches) setQueueSheet(true);
  };
  // 프로그램 화면의 "모집 중" 행: 대기열을 닫고 그 활동의 상세로. 넓은 화면은 홈에서 고른 것으로만 바꿔 바로 두 칸 상세가 뜨고
  // (한 열 화면을 스치지 않고 이력도 남지 않는다), 좁은 화면은 상세 화면으로 간다
  const openActivity = (row: Activity) => {
    closeQueue();
    selectActivity({ id: row.id, from: 'feed' });
    if (matchMedia(WIDE_QUERY).matches) return;
    const href = `/activities/${row.id}`;
    startNavigation(href);
    router.push(href);
  };
  // 화살표로 넘기기: 모달 어디에 초점이 있어도(카드가 새로 그려져 초점이 모달 상자로 떨어졌을 때 포함) 듣는다.
  // 다만 넓은 화면 오른쪽 칸(화살표는 스크롤), ⋯ 버튼과 그 메뉴(메뉴의 키), 시트가 열려 있을 때, 누르고 있어 되풀이되는 키는 넘기지 않는다
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as Element;
    if (
      stage === 'intro' ||
      sheet ||
      event.repeat ||
      target.closest(
        '[data-queue-program], [aria-haspopup="menu"], [role="menu"]',
      )
    )
      return;
    const delta = {
      ArrowDown: 1,
      ArrowRight: 1,
      PageDown: 1,
      ArrowUp: -1,
      ArrowLeft: -1,
      PageUp: -1,
    }[event.key];
    if (!delta) return;
    event.preventDefault();
    step(delta);
  };

  // 진입 화면의 카드 더미: 지금 볼 카드가 맨 위, 이어서 남은 카드, 이미 본 카드
  const stack = [
    ...QUEUE_PROGRAMS.slice(index),
    ...QUEUE_PROGRAMS.slice(0, index),
  ];
  const position = stage === 'end' ? QUEUE_TOTAL : index + 1;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && closeQueue()}>
      <DialogContent
        ref={contentRef}
        data-queue-modal
        showClose={false}
        aria-describedby={undefined}
        className={FULLSCREEN}
        // 진입 화면을 열면 처음 초점은 "첫 카드 보기"(닫기가 먼저 그려져 있어 그대로 두면 닫기로 간다)
        onOpenAutoFocus={(event) => {
          const start =
            contentRef.current?.querySelector<HTMLElement>(
              '[data-queue-start]',
            );
          if (!start) return;
          event.preventDefault();
          start.focus();
        }}
        onCloseAutoFocus={modalFocus.restoreFocus}
        onKeyDown={onKeyDown}
      >
        {modalFocus.capture}
        <DialogTitle className="sr-only">오늘의 맞춤 대기열</DialogTitle>
        <div
          className={`relative mx-auto grid size-full max-w-[1456px] md:grid-cols-2 ${stage === 'intro' ? '' : 'bg-background'}`}
        >
          {/* 진입 화면의 닫기는 화면 우상단(시안 ㉒-0). 카드 단계부터는 왼쪽 위 */}
          {stage === 'intro' && (
            <Button
              variant="glass"
              size="icon"
              icon="close"
              aria-label="닫기"
              className="absolute right-4 top-4 z-1 md:top-2"
              onClick={closeQueue}
            />
          )}
          {/* 왼쪽 칸(좁은 화면은 화면 전체) */}
          <div
            className={`relative min-h-0 ${stage === 'intro' ? INTRO_SURFACE : ''}`}
          >
            {stage === 'intro' ? (
              <QueueIntro programs={stack} onStart={startCards} />
            ) : (
              <>
                <div className="absolute inset-x-4 top-4 flex items-center justify-between md:top-2">
                  <Button
                    variant="glass"
                    size="icon"
                    icon="close"
                    aria-label="닫기"
                    onClick={closeQueue}
                  />
                  {/* 보이는 글은 "3 / 7", 읽히는 글은 "7개 중 3번째". 카드를 넘기면 바뀐 순서를 알린다 */}
                  <Text
                    as="span"
                    role="status"
                    variant="control"
                    weight="bold"
                    tabular
                    className="flex h-9 items-center rounded-full border-[.5px] border-black/8 bg-glass px-3.5 shadow-[0_4px_16px_rgba(0,0,0,.08)] backdrop-blur-[18px] dark:border-white/8 dark:shadow-control"
                  >
                    <span aria-hidden>
                      {position} / {QUEUE_TOTAL}
                    </span>
                    <span className="sr-only">
                      {QUEUE_TOTAL}개 중 {position}번째
                    </span>
                  </Text>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="glass"
                        size="icon"
                        aria-label="더 보기"
                        disabled={stage === 'end'}
                      >
                        <Svg src={MORE_ICON} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onSelect={() => leave(QUEUE_SIGNAL.DISMISS)}
                      >
                        관심 없어요
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() => leave(QUEUE_SIGNAL.LESS_FIELD)}
                      >
                        이 분야는 덜 보기
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() => leave(QUEUE_SIGNAL.HIDE_PROGRAM)}
                      >
                        이 프로그램 숨기기
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                {/* 카드 자리: 세로 스냅 스크롤. 한 장이 이 자리의 높이이고 그 안에 이유 칩과 9:16 카드를 가운데 둔다.
                    카드 폭은 자리 폭과 (높이 - 이유 칩 줄) × 9/16 가운데 작은 쪽이다(폰에서는 거의 가득). 지금 장이 아닌 장은 초점 · 읽기에서 뺀다.
                    카드를 빼면 다음 카드가 같은 자리로 올라와야 해서 브라우저의 스크롤 고정(overflow-anchor)을 끈다 */}
                <div
                  ref={scrollerRef}
                  className="absolute inset-x-0 bottom-[118px] top-[76px] snap-y snap-mandatory overflow-y-auto overscroll-contain [overflow-anchor:none] md:bottom-[100px] md:top-[60px]"
                >
                  {pages.map((at) => {
                    const item = QUEUE_PROGRAMS[at];
                    const current = at === index;
                    return (
                      <div
                        key={item?.id ?? 'end'}
                        data-queue-current={current || undefined}
                        inert={!current}
                        className="flex h-full snap-start snap-always items-center justify-center px-6 py-3 [container-type:size] md:px-4"
                      >
                        {item ? (
                          <div className="flex w-[min(100%,calc((100cqh-36px)*9/16))] flex-col">
                            <ul className="mb-3 flex h-6 flex-wrap gap-1.5 overflow-hidden">
                              {item.reasons.map((reason) => (
                                <li key={reason.text} className="flex">
                                  <Badge variant="mint">
                                    <Svg src={REASON_ICON[reason.kind]} />
                                    {reason.text}
                                  </Badge>
                                </li>
                              ))}
                            </ul>
                            <ProgramCard
                              program={item}
                              leaving={current && leaving}
                              onOpen={openDetail}
                              onFollow={follow}
                              onLeft={removeCard}
                            />
                          </div>
                        ) : (
                          <div className="size-full">
                            <QueueEnd />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                {/* 행동 줄: 상세와 같은 고정 CTA 줄을 셋(끝 화면은 둘)으로 나눈다 */}
                <div className="absolute inset-x-0 bottom-0 px-6 pb-9 md:px-4 md:pb-5">
                  {stage === 'end' ? (
                    <div key="end" className="grid grid-cols-2 gap-3">
                      <Button variant="mint" size="lg" onClick={refillQueue}>
                        더 받기
                      </Button>
                      <Button size="lg" onClick={closeQueue}>
                        홈으로
                      </Button>
                    </div>
                  ) : (
                    <div key="cards" className="grid grid-cols-3 gap-2 *:px-0">
                      <Button
                        variant="outline"
                        size="lg"
                        icon="close"
                        onClick={() => leave(QUEUE_SIGNAL.DISMISS)}
                      >
                        관심 없음
                      </Button>
                      <Button variant="outline" size="lg" onClick={skip}>
                        <Svg src={SKIP_ICON} />
                        건너뛰기
                      </Button>
                      <Button size="lg" onClick={follow}>
                        <Svg src={FOLLOW_ICON} />
                        팔로우
                      </Button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
          {/* 오른쪽 칸(넓은 화면만): 지금 카드의 프로그램 화면. 카드를 넘기면 크로스페이드(날아가기 0.2초 뒤 0.1초, 합쳐 0.3초 안) */}
          <div
            data-queue-program
            className={`hidden min-h-0 md:block ${stage === 'intro' ? INTRO_WAIT : ''}`}
          >
            {stage === 'cards' && program && (
              <div
                key={program.id}
                className="h-full overflow-y-auto px-6 pt-14 animate-in fade-in-0 duration-100"
              >
                <ProgramScreen
                  program={program}
                  onSelectActivity={openActivity}
                />
              </div>
            )}
          </div>
        </div>
        {/* 좁은 화면: 카드나 ⓘ를 누르면 프로그램 화면이 시트로 */}
        {program && (
          <Sheet open={sheet} onOpenChange={setQueueSheet}>
            <SheetContent
              aria-describedby={undefined}
              onCloseAutoFocus={sheetFocus.restoreFocus}
            >
              {sheetFocus.capture}
              <SheetHeader title={program.title} />
              <div className="-mx-5 min-h-0 overflow-y-auto px-5">
                <ProgramScreen
                  program={program}
                  onSelectActivity={openActivity}
                />
              </div>
            </SheetContent>
          </Sheet>
        )}
      </DialogContent>
    </Dialog>
  );
}
