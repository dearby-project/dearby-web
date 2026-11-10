'use client';

import { useEffect, useRef, useState } from 'react';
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
} from '@dearby/design-system';
import { QUEUE_PROGRAMS } from '@/entities/activity';
import { WIDE_QUERY } from '@/shared/lib';
import {
  QUEUE_SIGNAL,
  sendQueueSignal,
  SKIP_EARLY_WITHIN,
  type QueueSignal,
} from '../model/signals';
import {
  closeQueue,
  followProgram,
  nextCard,
  QUEUE_TOTAL,
  refillQueue,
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
  'bg-[linear-gradient(180deg,rgba(255,255,255,.96)_0,rgba(255,255,255,.9)_38%,rgba(210,240,238,.92)_72%,rgba(0,127,128,.22)_100%)] backdrop-blur-[6px] dark:bg-[linear-gradient(180deg,rgba(36,40,43,.72)_0,rgba(36,40,43,.72)_38%,rgba(210,240,238,.92)_72%,rgba(0,127,128,.22)_100%)] md:bg-[linear-gradient(180deg,#fff_0,#fff_40%,#E3F3F2_100%)] md:backdrop-blur-none dark:md:bg-[linear-gradient(180deg,var(--background)_0,var(--background)_40%,rgba(47,179,180,.16)_100%)]';
const INTRO_WAIT =
  'bg-[linear-gradient(180deg,rgba(255,255,255,.96),rgba(227,243,242,.96))] dark:bg-[linear-gradient(180deg,rgba(36,40,43,.72),rgba(227,243,242,.96))]';

/**
 * 맞춤 대기열(시안 "맞춤 대기열" ㉒-0 → ㉒ → ㉒-b, 흐름은 docs/flows/home.md). 홈 위에 전체 화면 모달로 뜬다.
 * 좁은 화면은 한 칸, 넓은 화면(md)은 두 칸 전체를 덮어 왼쪽 = 카드와 행동 줄, 오른쪽 = 지금 카드의 프로그램 화면이다(㉒-F).
 * 좁은 화면에서 카드나 ⓘ를 누르면 프로그램 화면이 시트로 올라온다.
 * 키보드: Esc는 닫기, 아래 · 오른쪽 화살표는 건너뛰기. 초점은 모달 안에 머물고 닫으면 홈의 대기열 카드로 돌아간다.
 * 데이터와 신호 전송은 없다: 예시 프로그램과 화면 안 상태로만 움직이고, 신호는 model/signals에 이름만 있다
 */
export function MatchQueueModal() {
  const { open, stage, index } = useMatchQueue();
  const [leaving, setLeaving] = useState(false);
  const [sheet, setSheet] = useState(false);
  const shownAt = useRef(0);
  const program = QUEUE_PROGRAMS[index];

  // 카드를 보기 시작한 때(건너뛰기가 이른지 가르는 기준)
  useEffect(() => {
    if (open && stage === 'cards') shownAt.current = Date.now();
  }, [open, stage, index]);

  // 누른 버튼이 단계가 바뀌며 사라지면(첫 카드 보기, 마지막 장의 행동 줄) 초점을 닫기로 옮겨 모달 안에 둔다
  const contentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const content = contentRef.current;
    if (open && content && !content.querySelector('button:focus'))
      content.querySelector('button')?.focus();
  }, [open, stage]);

  // 카드를 넘긴다: 위로 날아간 뒤 다음 카드. 동작 줄이기면 바로 바꾼다
  const leave = (signal?: QueueSignal) => {
    if (!program || leaving) return;
    if (signal) sendQueueSignal(signal, program.id);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) nextCard();
    else setLeaving(true);
  };
  const skip = () =>
    leave(
      Date.now() - shownAt.current < SKIP_EARLY_WITHIN
        ? QUEUE_SIGNAL.SKIP_EARLY
        : QUEUE_SIGNAL.COMPLETE,
    );
  const follow = () => {
    if (program) followProgram(program.id);
    leave(QUEUE_SIGNAL.LIKE);
  };
  const openDetail = () => {
    if (!program) return;
    sendQueueSignal(QUEUE_SIGNAL.OPEN_DETAIL, program.id);
    // 넓은 화면은 오른쪽 칸에 이미 프로그램 화면이 있다
    if (!matchMedia(WIDE_QUERY).matches) setSheet(true);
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
        onKeyDown={(event) => {
          // ⋯ 메뉴와 시트(포털)에서 올라온 키는 넘기지 않는다
          if (
            stage !== 'cards' ||
            !event.currentTarget.contains(event.target as Node)
          )
            return;
          if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
            event.preventDefault();
            skip();
          }
        }}
      >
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
                  <Text
                    as="span"
                    variant="control"
                    weight="bold"
                    tabular
                    aria-label={`${QUEUE_TOTAL}개 중 ${position}번째`}
                    className="flex h-9 items-center rounded-full border-[.5px] border-black/8 bg-white/74 px-3.5 shadow-[0_4px_16px_rgba(0,0,0,.08)] backdrop-blur-[18px] dark:border-white/8 dark:bg-[rgba(36,40,43,.72)] dark:shadow-control"
                  >
                    {position} / {QUEUE_TOTAL}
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
                      {/* 숨기기의 신호 이름은 아직 없다 */}
                      <DropdownMenuItem onSelect={() => leave()}>
                        이 프로그램 숨기기
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <div className="flex h-full flex-col px-6 pb-[118px] pt-[76px] md:px-4 md:pb-[100px] md:pt-[60px]">
                  {stage === 'end' || !program ? (
                    <QueueEnd />
                  ) : (
                    <>
                      <ul className="mb-3 flex flex-wrap gap-1.5">
                        {program.reasons.map((reason) => (
                          <li key={reason.text} className="flex">
                            <Badge variant="mint">
                              <Svg src={REASON_ICON[reason.kind]} />
                              {reason.text}
                            </Badge>
                          </li>
                        ))}
                      </ul>
                      <div className="relative flex min-h-0 flex-1">
                        {/* 뒤에 살짝 보이는 다음 카드 */}
                        {index + 1 < QUEUE_TOTAL && (
                          <div
                            aria-hidden
                            className="absolute inset-x-3 -bottom-3.5 top-3.5 rounded-xl bg-[#F3F6F6] shadow-control dark:bg-card"
                          />
                        )}
                        <ProgramCard
                          key={program.id}
                          program={program}
                          leaving={leaving}
                          onOpen={openDetail}
                          onFollow={follow}
                          onSkip={skip}
                          onLeft={() => {
                            setLeaving(false);
                            nextCard();
                          }}
                        />
                      </div>
                    </>
                  )}
                </div>
                {/* 행동 줄: 상세와 같은 고정 CTA 줄을 셋(끝 화면은 둘)으로 나눈다 */}
                <div className="absolute inset-x-0 bottom-0 px-6 pb-9 md:px-4 md:pb-5">
                  {stage === 'end' ? (
                    <div className="grid grid-cols-2 gap-3">
                      <Button variant="mint" size="lg" onClick={refillQueue}>
                        더 받기
                      </Button>
                      <Button size="lg" onClick={closeQueue}>
                        홈으로
                      </Button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2 *:px-0">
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
          {/* 오른쪽 칸(넓은 화면만): 지금 카드의 프로그램 화면. 카드를 넘기면 크로스페이드 */}
          <div
            className={`hidden min-h-0 md:block ${stage === 'intro' ? INTRO_WAIT : ''}`}
          >
            {stage === 'cards' && program && (
              <div
                key={program.id}
                className="h-full overflow-y-auto px-6 pt-14 animate-in fade-in-0 duration-300"
              >
                <ProgramScreen program={program} />
              </div>
            )}
          </div>
        </div>
        {/* 좁은 화면: 카드나 ⓘ를 누르면 프로그램 화면이 시트로 */}
        {program && (
          <Sheet open={sheet} onOpenChange={setSheet}>
            <SheetContent aria-describedby={undefined}>
              <SheetHeader title={program.title} />
              <div className="-mx-5 min-h-0 overflow-y-auto px-5">
                <ProgramScreen program={program} />
              </div>
            </SheetContent>
          </Sheet>
        )}
      </DialogContent>
    </Dialog>
  );
}
