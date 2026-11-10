'use client';

import { useEffect, useRef } from 'react';
import { Icon, KINDS, Svg } from '@dearby/design-system';
import { ddayOf, NOW, type QueueProgram } from '@/entities/activity';
import { FLAG_ICON, TAG_ICON } from './icons';

// 흰 22% 유리(시안 ㉒ 한정: 커버 위 태그 칩과 ⓘ)
const GLASS = 'bg-white/22 text-white backdrop-blur-[12px]';

/**
 * 맞춤 대기열의 프로그램 카드(시안 ㉒, 2026-11-04 확정 "소개팅 앱 카드식"): 커버 전면 + 아래 스크림(검정 0 → 85%, 글 묶음 위 40부터),
 * 그 위에 종류 · 조직 → 프로그램 이름 28/700 → 유리 태그 칩(두 줄까지) → 마감 D-day 캡슐과 ⓘ.
 * 커버가 없으면 브랜드 색 바탕 위쪽 가운데에 흰 상자의 로고 76을 둔다.
 * 카드를 누르면 onOpen(프로그램 화면), 두 번 누르면 onFollow, 위로 쓸어 넘기면 onSkip. ⓘ도 onOpen이다.
 * 한 번 누름과 두 번 누름을 나누느라 한 번 누름은 잠깐 기다렸다 부른다
 */
export function ProgramCard({
  program,
  leaving,
  onOpen,
  onFollow,
  onSkip,
  onLeft,
}: {
  program: QueueProgram;
  /** 넘기는 중: 위로 날아간다. 끝나면 onLeft */
  leaving: boolean;
  onOpen: () => void;
  onFollow: () => void;
  onSkip: () => void;
  onLeft: () => void;
}) {
  const click = useRef<ReturnType<typeof setTimeout>>(undefined);
  const downY = useRef<number | null>(null);
  const swiped = useRef(false);
  // 기다리던 한 번 누름은 카드가 내려가거나 다른 프로그램으로 바뀌면 버린다(다음 카드의 프로그램 화면이 열리지 않게)
  useEffect(() => () => clearTimeout(click.current), [program.id]);
  // 모집 예정은 "마감" 없이 같은 D-day만 쓴다(시안 배지 규칙)
  const deadline = program.deadline
    ? `마감 ${ddayOf(program.deadline, NOW)}`
    : program.opensAt && ddayOf(program.opensAt, NOW);
  return (
    <article
      // 눌러서 프로그램 화면(시트)을 열었다 닫으면 초점이 카드로 돌아오게 초점을 받을 수 있게 둔다(Tab 순서에는 넣지 않는다)
      tabIndex={-1}
      aria-label={`${program.title}, ${program.organization}`}
      className={`relative z-1 outline-none flex min-h-0 flex-1 touch-pan-x overflow-hidden rounded-xl text-white shadow-control ${leaving ? 'animate-queue-fly' : 'animate-in fade-in-0 duration-100'}`}
      style={
        program.cover ? undefined : { background: program.color ?? '#007F80' }
      }
      onAnimationEnd={(event) => {
        if (leaving && event.target === event.currentTarget) onLeft();
      }}
      onPointerDown={(event) => {
        downY.current = event.clientY;
        swiped.current = false;
      }}
      onPointerUp={(event) => {
        if (downY.current !== null && downY.current - event.clientY > 60) {
          swiped.current = true;
          onSkip();
        }
        downY.current = null;
      }}
      onClick={(event) => {
        if (swiped.current || (event.target as Element).closest('button'))
          return;
        clearTimeout(click.current);
        if (event.detail > 1) return onFollow();
        click.current = setTimeout(onOpen, 250);
      }}
    >
      {program.cover ? (
        <div
          role="img"
          aria-label={`${program.title} 커버`}
          className="absolute inset-0 bg-[#ddd] bg-cover bg-center dark:bg-[#1A1D1F]"
          style={{ backgroundImage: `url(${program.cover})` }}
        />
      ) : (
        program.logo && (
          <div className="absolute inset-x-0 top-[18%] grid place-items-center">
            {/* eslint-disable-next-line @next/next/no-img-element -- 예시 로고(public/img), 크기가 정해진 작은 그림 */}
            <img
              src={program.logo}
              alt=""
              className="size-[76px] rounded-md bg-white object-contain p-2.5 shadow-[0_6px_18px_rgba(0,0,0,.18)]"
            />
          </div>
        )
      )}
      <div className="absolute inset-x-[18px] bottom-4 isolate flex flex-col items-start gap-2">
        <div
          aria-hidden
          className="absolute -inset-x-[18px] -bottom-4 -top-10 -z-1 bg-linear-to-b from-black/0 via-black/80 via-30% to-black/85"
        />
        <div className="inline-flex items-center gap-[5px] text-caption font-semibold text-white/80 [&_svg]:size-3.5">
          <Svg src={KINDS[program.kind].svg} />
          {KINDS[program.kind].label} ·
          {program.logo && (
            // eslint-disable-next-line @next/next/no-img-element -- 예시 로고(public/img), 16 고정
            <img
              src={program.logo}
              alt=""
              className="size-4 rounded-[4px] bg-white dark:bg-[#2A2E31]"
            />
          )}
          {program.organization}
        </div>
        <h2 className="text-[28px] font-bold leading-[1.15]">
          {program.title}
        </h2>
        {program.tags.length > 0 && (
          <ul className="flex max-h-[66px] flex-wrap gap-1.5 overflow-hidden">
            {program.tags.map((tag) => (
              <li
                key={tag.text}
                className={`inline-flex h-[30px] items-center gap-[5px] whitespace-nowrap rounded-full px-[11px] text-caption [&_svg]:size-3.5 ${GLASS}`}
              >
                <Svg src={TAG_ICON[tag.icon]} />
                {tag.label && <b className="font-semibold">{tag.label}</b>}
                {tag.text}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-1 flex w-full items-center justify-between">
          {deadline ? (
            <span className="inline-flex h-8 items-center gap-[5px] rounded-full bg-primary px-3 text-caption font-bold text-primary-foreground shadow-primary [&_svg]:size-[15px]">
              <Svg src={FLAG_ICON} />
              {deadline}
            </span>
          ) : (
            <span />
          )}
          <button
            type="button"
            aria-label="자세히"
            className={`grid size-9 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white [&_svg]:size-5 ${GLASS}`}
            onClick={onOpen}
          >
            <Icon name="info" />
          </button>
        </div>
      </div>
    </article>
  );
}
