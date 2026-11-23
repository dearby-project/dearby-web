'use client';

import { useEffect, useRef, type KeyboardEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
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
import {
  nowMinute,
  prefetchActivity,
  selectActivity,
} from '@/entities/activity';
import {
  deleteBookmark,
  putBookmark,
  refreshBookmarks,
} from '@/entities/bookmark';
import {
  inPlaceValue,
  markEntry,
  pushInPlace,
  startNavigation,
  useNow,
  WIDE_QUERY,
} from '@/shared/lib';
import { SPARKLE_ICON, useOpenerFocus } from '@/shared/ui';
import {
  postQueueSignal,
  refetchQueue,
  useQueue,
  useRefillQueue,
} from '../api/queue';
import {
  QUEUE_SIGNAL,
  SKIP_EARLY_WITHIN,
  type QueueSignal,
  type RemovingSignal,
} from '../model/signals';
import {
  afterRefill,
  closeQueue,
  firstUnreacted,
  goToCard,
  markBookmarked,
  openQueue,
  markReacted,
  removeCard,
  setQueueLeaving,
  setQueueSheet,
  startCards,
  useMatchQueue,
} from '../model/store';
import type { QueueItem } from '../model/types';
import { hasQueueToggle, ProgramCard, QueueToggle } from './ProgramCard';
import { FLAG_ICON, MORE_ICON, SKIP_ICON } from './icons';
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

// 이력 칸의 표시(계약 "상세의 주소와 공유하기": 대기열에서 연 상세도 주소가 바뀌고, 뒤로 가면 대기열로 돌아온다).
// 값은 그때 보던 카드(시리즈)의 id다(스토어의 current)
/** 좁은 화면의 시리즈 화면 시트를 연 칸(주소는 /programs/{id}). 이 칸으로 돌아오면 대기열과 시트를 다시 연다 */
// 행동 줄에 주된 단추가 있을 때 앞의 셋: 좁으면 아이콘만 52 폭, 넓으면(행 480px부터) 글과 함께 같은 폭
const SECONDARY = 'w-13 flex-none px-0 @lg:w-auto @lg:flex-1';
const LABEL = 'sr-only @lg:not-sr-only';
const SHEET_ENTRY = 'dearbyQueueSheet';
/** 시리즈 화면의 활동 행으로 활동 상세를 열기 전 대기열이 떠 있던 칸. 이 칸으로 돌아오면 대기열을 다시 연다 */
const RETURN_ENTRY = 'dearbyQueueReturn';

/** 진입 화면 더미에 쌓는 카드 수 */
const INTRO_CARDS = 7;
/** 마우스 끌기: 이만큼(px) 움직여야 끌기로 본다(그 전에는 누름이다) */
const DRAG_START = 8;
/** 마우스 끌기: 놓았을 때 이만큼(px, 카드 자리 높이의 15%와 작은 쪽) 끌었으면 다음 · 이전 장으로 넘긴다 */
const DRAG_PAGE = 80;

const reducedMotion = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 화면이 저절로 남기는 반응(끝까지 봄 · 일찍 넘김 · 자세히 봄): 실패해도 화면은 그대로다 */
const fire = (kind: QueueSignal, item: QueueItem) =>
  void postQueueSignal(kind, item.activity.id).catch(() => {});

/**
 * 맞춤 대기열(시안 "맞춤 대기열" ㉒-0 → ㉒ → ㉒-b, 흐름은 docs/flows/home.md). 홈 · 발견 위에 전체 화면 모달로 뜬다.
 * 카드는 서버의 오늘 묶음(GET /v1/discover/queue)이고 카드 한 장이 시리즈(프로그램) 하나다(대표 활동 하나의 모집 상태를 보인다). 반응은 서버에 남기고(POST /v1/me/recommendation-signals) 화면은 받아 둔 묶음을 바로 고쳐 그린다.
 * 좁은 화면은 한 칸, 넓은 화면(md)은 두 칸 전체를 덮어 왼쪽 = 카드와 행동 줄, 오른쪽 = 지금 카드의 프로그램 화면이다(㉒-F).
 * 카드는 세로 9:16이고 쇼츠처럼 한 장씩 위아래로 넘긴다(계약 "맞춤 대기열 화면"): 카드 자리가 세로 스냅 스크롤이라 터치로 쓸어 넘기기는 브라우저의 스크롤 그대로이고,
 * 마우스로 카드를 위아래로 끌기(놓으면 가까운 장으로 스냅) · 마우스 휠 · 화살표 키도 같은 스크롤을 움직인다. 마지막 카드 아래 한 장이 끝 화면이고, 위로 되돌아가 지난 카드를 다시 볼 수 있다.
 * 관심 없어요(그 시리즈를 다시 보여 주지 않는다) · 자격 안 됨은 카드가 위로 날아가며 묶음에서 빠지고 그 자리에 다음 카드가 온다.
 * 찜 · 분야 덜 보기 · 건너뛰기는 다음 카드로 넘긴다. 시리즈에 기수가 둘 이상이면 자격 안 됨은 그 활동만 빼서 카드는 남고 다음 대표로 바뀐다(다음 카드로 넘기고 묶음을 다시 받는다).
 * 좁은 화면에서 카드나 ⓘ를 누르면 시리즈(프로그램) 화면이 시트로 올라온다.
 * 시리즈 화면의 활동 행을 누르면 대기열을 닫고 그 활동의 상세로 간다: inlineDetail(홈)의 넓은 화면은 이동 없이 홈의 두 칸 상세가 바로 뜨고(주소는 홈이 /activities/{id}로 바꾼다), 그 밖에는 /activities/{id}.
 * 주소(계약 "상세의 주소와 공유하기"): 좁은 화면의 시리즈 화면 시트는 주소가 /programs/{id}로 바뀌고 뒤로 가면 시트가 닫힌다.
 * 상세로 간 뒤 뒤로 오면 대기열(시트에서 갔으면 시트까지)이 그 카드로 다시 열린다.
 * 키보드: Esc는 닫기. 아래 · 오른쪽 화살표와 PageDown은 다음 카드, 위 · 왼쪽 화살표와 PageUp은 이전 카드다(넓은 화면 오른쪽 칸에서는 스크롤, ⋯ 버튼과 메뉴에서는 메뉴의 키, 시트가 열려 있거나 누르고 있는 되풀이는 무시).
 * 진입 화면을 열면 처음 초점은 "첫 카드 보기"다. 초점은 모달 안에 머물고, 닫으면 연 곳(대기열 카드)으로, 시트를 닫으면 ⓘ나 카드로 돌아간다(useOpenerFocus)
 */
export function MatchQueueModal({
  inlineDetail = false,
}: {
  /** 넓은 화면에서 "모집 중" 행을 누르면 화면을 옮기지 않고 홈의 두 칸 상세로 띄운다(홈) */
  inlineDetail?: boolean;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const queue = useQueue();
  const refill = useRefillQueue();
  const bundle = queue.data;
  const items = bundle?.items ?? [];
  const { open, stage, current, sheet, leaving, exhausted } = useMatchQueue();
  const nowMin = nowMinute(useNow(60_000));
  const modalFocus = useOpenerFocus();
  const sheetFocus = useOpenerFocus();
  const shownAt = useRef(0);
  // "보이는 카드"(zustand current: 행동 줄 · 오른쪽 칸이 따른다)와 "신호를 보낼 카드"를 나눈다.
  // 보이는 카드는 스크롤 위치에서 스크롤 중에도 바로 정하고, 신호(SKIP_EARLY · COMPLETE · 본 것)는 스크롤이 멈춘 뒤 settled(마지막으로 멈춘 카드)에서 옮겨 간 곳으로 한 번만 보낸다.
  // activeScroll: 스크롤 중(마지막 scroll 뒤 settle 전). settled: 마지막으로 멈춘 카드의 시리즈 id(끝 화면은 null).
  // stepTarget: 단추 · 키 · 휠이 스크롤을 시키는 중이면 그 장(그동안은 스크롤 위치로 보이는 카드를 다시 정하지 않는다: 가는 도중 되돌아가 보이지 않게)
  const activeScroll = useRef(false);
  const settled = useRef<string | null>(null);
  const stepTarget = useRef<number | null>(null);
  // 지금 카드(없으면 끝 화면)와 그 장. 장은 카드들과 끝 화면 한 장이다
  const index = items.findIndex((it) => it.program.id === current);
  const item = index >= 0 ? items[index] : undefined;
  const toggle = hasQueueToggle(item);
  const page = item ? index : items.length;
  const scrollerRef = useRef<HTMLDivElement>(null);
  // 카드 자리(스크롤)가 그려져 있는지: 카드와 끝 화면 단계
  const scrolling = open && stage !== 'intro';
  // 지금 카드(시리즈 id)에 넘김 신호를 이미 보냈는지(찜 · 분야 덜 보기 · 자격 안 됨으로 넘기면 SKIP_EARLY · COMPLETE를 더 보내지 않는다)
  const acted = useRef<string | null>(null);
  // 마우스로 끄는 중인지(그동안은 스크롤이 멈춰도 카드를 바꾸지 않는다)
  const dragging = useRef(false);
  // 스크롤 이벤트가 읽는 지금의 카드 목록
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  });

  // 좁은 화면의 시리즈 화면 시트 ↔ 주소. 열면 /programs/{id}를 이력에 더하고, 화면에서 닫으면(닫기 · 바깥 · 대기열 닫기) 그 칸에서 뒤로 간다
  const sheetEntry = useRef(false);
  const sheetProgram = sheet ? item?.program.id : undefined;
  useEffect(() => {
    if (sheetProgram && !sheetEntry.current) {
      sheetEntry.current = true;
      if (!inPlaceValue(SHEET_ENTRY))
        pushInPlace(
          `/programs/${sheetProgram}`,
          SHEET_ENTRY,
          useMatchQueue.getState().current,
        );
    } else if (!sheetProgram && sheetEntry.current) {
      sheetEntry.current = false;
      if (inPlaceValue(SHEET_ENTRY)) window.history.back();
    }
  }, [sheetProgram]);

  // 뒤로 · 앞으로 가기로 이 칸에 왔을 때: 시트 칸을 떠났으면 시트를 닫고, 대기열이 떠 있던 칸이면 그 카드로 다시 연다
  useEffect(() => {
    if (!bundle) return;
    const restore = () => {
      const state = useMatchQueue.getState();
      const sheetCard = inPlaceValue(SHEET_ENTRY);
      const returnCard = inPlaceValue(RETURN_ENTRY);
      if (state.sheet && !sheetCard) {
        sheetEntry.current = false;
        setQueueSheet(false);
      }
      const card = sheetCard ?? returnCard;
      if (typeof card !== 'string' || (state.open && !returnCard)) return;
      if (returnCard) markEntry(RETURN_ENTRY, undefined);
      openQueue(bundle);
      if (bundle.items.some((it) => it.program.id === card)) goToCard(card);
      if (sheetCard) {
        sheetEntry.current = true;
        setQueueSheet(true);
      }
    };
    restore();
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, [bundle]);

  // 카드를 보기 시작한 때(건너뛰기가 이른지 가르는 기준)와 신호의 기준 카드. 스크롤로 넘기는 중에는 바꾸지 않고 멈출 때(settle) 정한다.
  // 스크롤 밖에서 카드가 바뀌면(열기 · 카드 빼기 · 더 받기 · 되돌아오기) 여기서 바로 정한다
  useEffect(() => {
    if (activeScroll.current) return;
    settled.current = current;
    if (open && stage === 'cards') shownAt.current = Date.now();
  }, [open, stage, current]);

  // 지금 카드가 묶음에서 사라졌으면(다시 받은 묶음에서 걸러짐) 반응하지 않은 첫 카드로, 없으면 끝 화면으로 옮긴다
  useEffect(() => {
    if (!open || stage !== 'cards' || leaving || item || !bundle) return;
    goToCard(firstUnreacted(bundle)?.program.id ?? null);
  }, [open, stage, leaving, item, bundle]);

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
  // 위로 되돌아갈 때는 남기지 않는다. 터치 스와이프 · 마우스 끌기 · 휠 · 화살표 · 건너뛰기가 모두 이 길로 온다.
  // 마우스 끌기도 여기서 받는다: 조금(DRAG_START) 움직이면 끌기가 되어 스냅을 잠시 끄고 스크롤을 손을 따라 옮기며(한 번에 한 장까지),
  // 놓으면 충분히(DRAG_PAGE) 끌었을 때 다음 · 이전 장으로, 아니면 제자리로 부드럽게 붙인 뒤 스냅을 되돌린다. 끈 뒤 따라오는 누름(카드 열기 · 단추)은 한 번 막는다.
  // 터치는 브라우저의 스크롤에 그대로 맡긴다(pointer 이벤트로 가로채지 않는다)
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scrolling || !scroller) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let frame = 0;
    const pageAt = () => {
      const list = itemsRef.current;
      return Math.min(
        Math.max(Math.round(scroller.scrollTop / scroller.clientHeight), 0),
        list.length,
      );
    };
    // 스크롤 중: 가운데에 가장 가까운 장을 바로 보이는 카드로 삼는다(휠 · 트랙패드 · 터치 · 끌기 · 스크롤바 어느 길이든 같다). 신호는 보내지 않는다
    const follow = () => {
      frame = 0;
      if (!scroller.clientHeight || stepTarget.current !== null) return;
      if (useMatchQueue.getState().leaving) return;
      const id = itemsRef.current[pageAt()]?.program.id ?? null;
      if (id !== useMatchQueue.getState().current) goToCard(id);
    };
    // 스크롤이 멈췄다: 멈춘 장을 보이는 카드로 확정하고, 마지막으로 멈춘 카드에서 아래로 옮겨 갔으면 떠난 카드에 SKIP_EARLY(본 지 3초 안) · COMPLETE를 한 번 남긴다
    const settle = () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      frame = 0;
      const height = scroller.clientHeight;
      if (!height || dragging.current) return;
      activeScroll.current = false;
      stepTarget.current = null;
      const state = useMatchQueue.getState();
      if (state.leaving) return;
      const list = itemsRef.current;
      const at = pageAt();
      const next = list[at]?.program.id ?? null;
      if (next !== state.current) goToCard(next);
      if (next === settled.current) return;
      const from = list.findIndex((it) => it.program.id === settled.current);
      const left = list[from];
      if (left && at > from && acted.current !== left.program.id) {
        fire(
          Date.now() - shownAt.current < SKIP_EARLY_WITHIN
            ? QUEUE_SIGNAL.SKIP_EARLY
            : QUEUE_SIGNAL.COMPLETE,
          left,
        );
        markReacted(queryClient, left);
      }
      acted.current = null;
      settled.current = next;
      shownAt.current = Date.now();
    };
    // scrollend가 없는 브라우저(iOS Safari 등)는 스크롤이 0.12초 멈추면 멈춘 것으로 본다
    const onScroll = () => {
      activeScroll.current = true;
      if (!frame) frame = requestAnimationFrame(follow);
      clearTimeout(timer);
      timer = setTimeout(settle, 120);
    };

    let drag: { id: number; y: number; top: number } | null = null;
    let restoreTimer: ReturnType<typeof setTimeout> | undefined;
    const restoreSnap = () => {
      clearTimeout(restoreTimer);
      scroller.removeEventListener('scrollend', restoreSnap);
      scroller.style.scrollSnapType = '';
      delete scroller.dataset.dragging;
      dragging.current = false;
      settle();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      drag = { id: event.pointerId, y: event.clientY, top: scroller.scrollTop };
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return;
      const dy = event.clientY - drag.y;
      if (!dragging.current) {
        if (Math.abs(dy) < DRAG_START) return;
        if (useMatchQueue.getState().leaving) return void (drag = null);
        dragging.current = true;
        clearTimeout(restoreTimer);
        scroller.setPointerCapture(event.pointerId);
        scroller.style.scrollSnapType = 'none';
        scroller.dataset.dragging = '';
      }
      event.preventDefault();
      const height = scroller.clientHeight;
      const base = Math.round(drag.top / height) * height;
      const max = scroller.scrollHeight - height;
      scroller.scrollTop = Math.min(
        Math.max(drag.top - dy, base - height, 0),
        base + height,
        max,
      );
    };
    const onPointerUp = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return;
      const { y, top } = drag;
      drag = null;
      if (!dragging.current) return;
      if (scroller.hasPointerCapture(event.pointerId))
        scroller.releasePointerCapture(event.pointerId);
      const block = (click: MouseEvent) => {
        click.preventDefault();
        click.stopPropagation();
      };
      window.addEventListener('click', block, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', block, true));
      const height = scroller.clientHeight;
      const dy = event.type === 'pointercancel' ? 0 : event.clientY - y;
      const from = Math.round(top / height);
      const last = Math.round(scroller.scrollHeight / height) - 1;
      const moved = Math.abs(dy) >= Math.min(DRAG_PAGE, height * 0.15);
      const to = Math.min(
        Math.max(from - (moved ? Math.sign(dy) : 0), 0),
        last,
      );
      const target = to * height;
      if (Math.abs(scroller.scrollTop - target) < 1) return restoreSnap();
      scroller.addEventListener('scrollend', restoreSnap);
      // scrollend가 없는 브라우저와 동작 줄이기(바로 옮김)를 위한 대비
      restoreTimer = setTimeout(restoreSnap, reducedMotion() ? 0 : 600);
      scroller.scrollTo({
        top: target,
        behavior: reducedMotion() ? 'instant' : 'smooth',
      });
    };
    const onDragStart = (event: DragEvent) => event.preventDefault();

    scroller.addEventListener('scroll', onScroll, { passive: true });
    scroller.addEventListener('scrollend', settle);
    scroller.addEventListener('pointerdown', onPointerDown);
    scroller.addEventListener('pointermove', onPointerMove);
    scroller.addEventListener('pointerup', onPointerUp);
    scroller.addEventListener('pointercancel', onPointerUp);
    scroller.addEventListener('dragstart', onDragStart);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      clearTimeout(restoreTimer);
      dragging.current = false;
      scroller.style.scrollSnapType = '';
      delete scroller.dataset.dragging;
      scroller.removeEventListener('scroll', onScroll);
      scroller.removeEventListener('scrollend', settle);
      scroller.removeEventListener('scrollend', restoreSnap);
      scroller.removeEventListener('pointerdown', onPointerDown);
      scroller.removeEventListener('pointermove', onPointerMove);
      scroller.removeEventListener('pointerup', onPointerUp);
      scroller.removeEventListener('pointercancel', onPointerUp);
      scroller.removeEventListener('dragstart', onDragStart);
    };
  }, [scrolling, queryClient]);

  // 스크롤 밖에서 카드가 바뀌면(다시 열기, 더 받기) 그 장으로 바로 옮긴다. 한 장 차이(키 · 단추)만 부드럽게 넘긴다.
  // 카드를 빼면 다음 카드가 같은 장으로 올라와 스크롤은 그대로다
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!open || !scroller || dragging.current || activeScroll.current) return;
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
  }, [open, current]);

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
    if (!scroller || leaving || dragging.current) return;
    const to = Math.min(Math.max(page + delta, 0), items.length);
    if (to === page) return;
    // 보이는 카드는 스크롤이 멈추길 기다리지 않고 바로 옮긴다(신호는 멈춘 뒤 settle이 보낸다)
    activeScroll.current = true;
    stepTarget.current = to;
    goToCard(items[to]?.program.id ?? null);
    scroller.scrollTo({
      top: to * scroller.clientHeight,
      behavior: reducedMotion() ? 'instant' : 'smooth',
    });
  };
  useEffect(() => {
    stepRef.current = step;
  });
  const skip = () => step(1);
  // 찜(북마크, 2026-11-17 결정: 찜과 관심 있어요는 하나): 누른 카드에 머문다(2026-11-24 사용자 결정: 찜 · 팔로우 · 열리면 알림은 카드를 넘기지 않는다). 이미 찜한 카드면 찜을 취소한다.
  // PUT · DELETE /v1/bookmarks/{id}. 실패하면 표시를 되돌린다. 찜은 그 카드에 대한 반응이라 나중에 이 카드를 떠나도 넘김 신호(SKIP_EARLY · COMPLETE)를 더 남기지 않는다
  const bookmark = () => {
    if (!item || leaving) return;
    const id = item.activity.id;
    if (item.bookmarked) {
      markBookmarked(queryClient, id, false);
      deleteBookmark(id)
        .then(() => refreshBookmarks(queryClient))
        .catch(() => markBookmarked(queryClient, id, true));
      return;
    }
    markBookmarked(queryClient, id, true);
    putBookmark(id)
      .then(() => refreshBookmarks(queryClient))
      .catch(() => markBookmarked(queryClient, id, false));
    acted.current = item.program.id;
  };
  // 카드를 뺀다: 위로 날아간 뒤 묶음에서 빠지고 그 자리에 다음 카드. 동작 줄이기면 바로 뺀다. 남기지 못했으면 서버의 묶음을 다시 받는다.
  // 신호는 대표 활동 id로 보낸다. 관심 없어요 · 시리즈 숨기기는 서버가 시리즈 전체를 거른다.
  // 자격 안 됨은 그 활동만 빠져서 시리즈에 다른 기수(activityCount가 2 이상)가 있으면 카드가 남고 다음 대표로 바뀐다:
  // 카드는 빼지 않고 본 것으로 하고 다음 카드로 넘긴 뒤 서버의 묶음을 다시 받아 새 대표를 그린다
  const leave = (signal: RemovingSignal) => {
    if (!item || leaving) return;
    if (signal === QUEUE_SIGNAL.INELIGIBLE && item.activityCount > 1) {
      postQueueSignal(signal, item.activity.id).then(
        () => refetchQueue(queryClient),
        () => refetchQueue(queryClient),
      );
      markReacted(queryClient, item);
      acted.current = item.program.id;
      step(1);
      return;
    }
    postQueueSignal(signal, item.activity.id).catch(() =>
      refetchQueue(queryClient),
    );
    if (reducedMotion()) removeCard(queryClient, item);
    else setQueueLeaving(true);
  };
  // 분야 덜 보기: 고른 분야를 덜 보이게 하고 그 카드는 묶음에서 뺀다(다음 카드로, 위로 되돌아가도 나오지 않는다. 관심 없음과 같은 빼기).
  // 신호를 남기지 못했으면 서버의 묶음을 다시 받는다
  const lessField = (tagId: string) => {
    if (!item || leaving) return;
    postQueueSignal(QUEUE_SIGNAL.LESS_FIELD, item.activity.id, tagId).catch(
      () => refetchQueue(queryClient),
    );
    if (reducedMotion()) removeCard(queryClient, item);
    else setQueueLeaving(true);
  };
  const openDetail = () => {
    if (!item) return;
    fire(QUEUE_SIGNAL.OPEN_DETAIL, item);
    // 넓은 화면은 오른쪽 칸에 이미 프로그램 화면이 있다
    if (!matchMedia(WIDE_QUERY).matches) setQueueSheet(true);
  };
  // 시리즈 화면의 활동 행: 대기열을 닫고 그 활동의 상세로. 홈의 넓은 화면은 홈에서 고른 것으로만 바꿔 바로 두 칸 상세가 뜨고
  // (한 열 화면을 스치지 않는다. 주소는 홈이 /activities/{id}로 바꾼다), 그 밖에는 상세 화면으로 간다
  const openActivity = (row: Activity) => {
    // 시트에서 갔으면 시트 칸(/programs/{id})을 이력에 남겨 두고, 아니면 지금 칸에 대기열이 떠 있었다고 남긴다. 뒤로 오면 다시 연다
    if (sheetEntry.current) sheetEntry.current = false;
    else markEntry(RETURN_ENTRY, current);
    closeQueue();
    prefetchActivity(queryClient, row.id);
    if (inlineDetail) {
      selectActivity({ id: row.id, from: 'feed' });
      if (matchMedia(WIDE_QUERY).matches) return;
    }
    const href = `/activities/${row.id}`;
    startNavigation(href);
    router.push(href);
  };
  const more = () => {
    if (!bundle || refill.isPending) return;
    refill.mutate(undefined, { onSuccess: afterRefill });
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

  const total = bundle?.totalCount ?? 0;
  const seen = bundle?.seen ?? 0;
  // 진입 화면의 카드 더미: 지금 볼 카드가 맨 위, 이어서 남은 카드, 이미 본 카드
  const stack = [
    ...items.slice(Math.max(index, 0)),
    ...items.slice(0, Math.max(index, 0)),
  ].slice(0, INTRO_CARDS);
  // "3 / 7": 본 수 + 1 / 전체(서버 안내). 끝 화면은 전체 / 전체
  const position = stage === 'end' ? total : Math.min(seen + 1, total);
  // 끝 화면의 글: 더 받아도 그대로였거나 오늘 고른 활동이 없다
  const nothingMore = exhausted || total === 0;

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
              <QueueIntro
                items={stack}
                total={total}
                personalized={bundle?.personalized ?? false}
                onStart={startCards}
              />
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
                  {/* 보이는 글은 "3 / 7", 읽히는 글은 "7개 중 3번째". 카드를 넘기면 바뀐 순서를 알린다. 오늘 고른 활동이 없으면 비운다 */}
                  <Text
                    as="span"
                    role="status"
                    variant="control"
                    weight="bold"
                    tabular
                    className={`flex h-9 items-center rounded-full border-[.5px] border-black/8 bg-glass px-3.5 shadow-[0_4px_16px_rgba(0,0,0,.08)] backdrop-blur-[18px] dark:border-white/8 dark:shadow-control ${total === 0 ? 'invisible' : ''}`}
                  >
                    <span aria-hidden>
                      {position} / {total}
                    </span>
                    <span className="sr-only">
                      {total}개 중 {position}번째
                    </span>
                  </Text>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="glass"
                        size="icon"
                        aria-label="더 보기"
                        disabled={stage === 'end' || !item}
                      >
                        <Svg src={MORE_ICON} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {/* 관심 없어요는 그 시리즈를 다시 보여 주지 않는다(2026-11-23). 시리즈 숨기기와 같은 결과라 따로 두지 않는다 */}
                      <DropdownMenuItem
                        className="flex-col items-start justify-center gap-0.5 py-2"
                        onSelect={() => leave(QUEUE_SIGNAL.DISMISS)}
                      >
                        관심 없어요
                        <span className="text-caption font-normal text-muted-foreground">
                          이 시리즈를 다시 보여 주지 않아요
                        </span>
                      </DropdownMenuItem>
                      {/* 분야 덜 보기: 그 카드의 분야마다 한 줄(분야가 없으면 없다) */}
                      {item?.fields.map((field) => (
                        <DropdownMenuItem
                          key={field.id}
                          onSelect={() => lessField(field.id)}
                        >
                          {field.name} 분야 덜 보기
                        </DropdownMenuItem>
                      ))}
                      {/* 시리즈에 다른 기수가 있으면 이 기수만 빠지고 카드는 남는다 */}
                      <DropdownMenuItem
                        className="flex-col items-start justify-center gap-0.5 py-2"
                        onSelect={() => leave(QUEUE_SIGNAL.INELIGIBLE)}
                      >
                        지원 자격이 안 돼요
                        {item && item.activityCount > 1 && (
                          <span className="text-caption font-normal text-muted-foreground">
                            이 기수만 빼고 다른 기수를 보여 줘요
                          </span>
                        )}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                {/* 카드 자리: 세로 스냅 스크롤. 한 장이 이 자리의 높이이고 그 안에 이유 칩과 9:16 카드를 가운데 둔다.
                    카드 폭은 자리 폭과 (높이 - 이유 칩 줄) × 9/16 가운데 작은 쪽이다(폰에서는 거의 가득). 지금 장이 아닌 장은 초점 · 읽기에서 뺀다.
                    카드를 빼면 다음 카드가 같은 자리로 올라와야 해서 브라우저의 스크롤 고정(overflow-anchor)을 끈다.
                    터치는 브라우저의 스크롤 그대로이고(touch-action을 막지 않는다) 마우스는 끌기로 넘긴다(위 효과) */}
                <div
                  ref={scrollerRef}
                  className="absolute inset-x-0 bottom-[118px] top-[76px] select-none snap-y snap-mandatory overflow-y-auto overscroll-contain [overflow-anchor:none] data-dragging:cursor-grabbing md:bottom-[100px] md:top-[60px]"
                >
                  {items.map((it, at) => {
                    const here = at === page;
                    return (
                      <div
                        key={it.program.id}
                        data-queue-current={here || undefined}
                        inert={!here}
                        className="flex h-full snap-start snap-always items-center justify-center px-6 py-3 [container-type:size] md:px-4"
                      >
                        <div className="flex w-[min(100%,calc((100cqh-36px)*9/16))] flex-col">
                          <ul className="mb-3 flex h-6 flex-wrap gap-1.5 overflow-hidden">
                            {it.reasons.map((reason) => (
                              <li
                                key={reason}
                                className="flex min-w-0 max-w-full"
                              >
                                <Badge
                                  variant="mint"
                                  className="min-w-0 max-w-full"
                                >
                                  <Svg
                                    src={
                                      isStatusReason(reason)
                                        ? FLAG_ICON
                                        : SPARKLE_ICON
                                    }
                                  />
                                  <span className="truncate">{reason}</span>
                                </Badge>
                              </li>
                            ))}
                          </ul>
                          <ProgramCard
                            item={it}
                            nowMin={nowMin}
                            leaving={here && leaving}
                            onOpen={openDetail}
                            onLeft={() => removeCard(queryClient, it)}
                          />
                        </div>
                      </div>
                    );
                  })}
                  <div
                    key="end"
                    data-queue-current={page === items.length || undefined}
                    inert={page !== items.length}
                    className="flex h-full snap-start snap-always items-center justify-center px-6 py-3 md:px-4"
                  >
                    <div className="size-full">
                      <QueueEnd
                        exhausted={nothingMore}
                        bookmarked={items.filter((it) => it.bookmarked)}
                        nowMin={nowMin}
                        onSelect={openActivity}
                      />
                    </div>
                  </div>
                </div>
                {/* 행동 줄: 상세와 같은 고정 CTA 줄을 셋(끝 화면은 둘)으로 나눈다 */}
                <div className="absolute inset-x-0 bottom-0 px-6 pb-9 md:px-4 md:pb-5">
                  {stage === 'end' ? (
                    <div key="end" className="grid grid-cols-2 gap-3">
                      <Button
                        variant="mint"
                        size="lg"
                        disabled={exhausted}
                        aria-busy={refill.isPending || undefined}
                        onClick={more}
                      >
                        {refill.isError ? '다시 받기' : '더 받기'}
                      </Button>
                      <Button size="lg" onClick={closeQueue}>
                        {inlineDetail ? '홈으로' : '닫기'}
                      </Button>
                    </div>
                  ) : (
                    <div
                      key="cards"
                      className={
                        toggle
                          ? '@container flex gap-2'
                          : 'grid grid-cols-3 gap-2 *:px-0'
                      }
                    >
                      {/* 모집 예정 · 마감 카드는 넷째 칸에 "열리면 알림" · "시리즈 팔로우"가 주된 단추로 오고(iOS와 같은 자리), 찜은 윤곽선이 된다.
                          좁으면 앞의 셋은 아이콘만(글은 화면 읽기 이름으로 남는다) */}
                      <Button
                        variant="outline"
                        size="lg"
                        icon="close"
                        className={toggle ? SECONDARY : undefined}
                        onClick={() => leave(QUEUE_SIGNAL.DISMISS)}
                      >
                        <span className={toggle ? LABEL : undefined}>
                          관심 없음
                        </span>
                      </Button>
                      <Button
                        variant="outline"
                        size="lg"
                        className={toggle ? SECONDARY : undefined}
                        onClick={skip}
                      >
                        <Svg src={SKIP_ICON} />
                        <span className={toggle ? LABEL : undefined}>
                          건너뛰기
                        </span>
                      </Button>
                      <Button
                        variant={toggle ? 'outline' : 'default'}
                        size="lg"
                        icon={item?.bookmarked ? 'bookmarkFill' : 'bookmark'}
                        aria-pressed={item?.bookmarked ?? false}
                        className={toggle ? SECONDARY : undefined}
                        onClick={bookmark}
                      >
                        <span className={toggle ? LABEL : undefined}>찜</span>
                      </Button>
                      {item && toggle && <QueueToggle item={item} />}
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
            {stage === 'cards' && item && (
              <div
                key={item.program.id}
                className="h-full overflow-y-auto px-6 pt-14 animate-in fade-in-0 duration-100"
              >
                <ProgramScreen
                  program={item.program}
                  nowMin={nowMin}
                  onSelectActivity={openActivity}
                />
              </div>
            )}
          </div>
        </div>
        {/* 좁은 화면: 카드나 ⓘ를 누르면 프로그램 화면이 시트로 */}
        {item && (
          <Sheet open={sheet} onOpenChange={setQueueSheet}>
            <SheetContent
              aria-describedby={undefined}
              onCloseAutoFocus={sheetFocus.restoreFocus}
            >
              {sheetFocus.capture}
              <SheetHeader title={item.program.name} />
              <div className="-mx-5 min-h-0 overflow-y-auto px-5">
                <ProgramScreen
                  program={item.program}
                  nowMin={nowMin}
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

/**
 * 모집 상태의 날짜 이유(서버 docs/api/recommendation.md "이유"의 마지막 칸)인지: "11월 7일 마감", "12월 1일 모집 시작",
 * "지난 기수 · 다음 기수는 팔로우로 알림". 깃발 아이콘으로 그린다(나머지는 관심 이유라 반짝이)
 */
const isStatusReason = (reason: string) =>
  reason.endsWith('마감') ||
  reason.endsWith('모집 시작') ||
  reason.startsWith('지난 기수 ·');
