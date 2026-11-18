'use client';

import { useEffect, useRef } from 'react';
import { Icon, Svg } from '@dearby/design-system';
import { periodText, placeLine, recruitDdayLabel } from '@/entities/activity';
import { KindText, markOf } from '@/entities/program';
import type { QueueItem } from '../model/types';
import { FLAG_ICON, TAG_ICON } from './icons';

// 흰 22% 유리(시안 ㉒ 한정: 커버 위 칩과 ⓘ)
const GLASS = 'bg-white/22 text-white backdrop-blur-[12px]';
const CHIP = `inline-flex h-[30px] items-center gap-[5px] whitespace-nowrap rounded-full px-[11px] text-caption [&_svg]:size-3.5 ${GLASS}`;

/**
 * 맞춤 대기열의 카드(시안 ㉒, 2026-11-04 확정 "소개팅 앱 카드식"): 카드 한 장이 활동 하나다(서버 대기열의 항목).
 * 커버 전면 + 아래 스크림(검정 0 → 85%, 글 묶음 위 40부터), 그 위에 종류 · 여는 쪽 → 활동 이름 28/700 → 유리 칩(활동 기간 · 장소 · 이유 칩에 없는 분야, 두 줄까지) → 마감 D-day 캡슐과 ⓘ.
 * 커버는 프로그램의 cover, 없으면 브랜드 색 바탕 위쪽 가운데에 흰 상자의 로고 76(로고가 없으면 첫 글자)을 둔다.
 * 비율은 쇼츠처럼 세로 9:16이고 폭은 놓인 자리가 정한다(계약 "맞춤 대기열 화면"). 위아래 넘기기는 카드가 아니라 감싼 스크롤이 한다.
 * 카드를 누르면 onOpen(프로그램 화면), 두 번 누르면 onLike. ⓘ도 onOpen이다.
 * 한 번 누름과 두 번 누름을 나누느라 한 번 누름은 잠깐 기다렸다 부른다. 마우스로 끌어 넘긴 뒤의 누름은 감싼 스크롤이 먼저 막는다
 */
export function ActivityCard({
  item,
  nowMin,
  leaving,
  onOpen,
  onLike,
  onLeft,
}: {
  item: QueueItem;
  nowMin: number;
  /** 빼는 중: 위로 날아간다. 끝나면 onLeft */
  leaving: boolean;
  onOpen: () => void;
  onLike: () => void;
  onLeft: () => void;
}) {
  const { activity, program } = item;
  const click = useRef<ReturnType<typeof setTimeout>>(undefined);
  // 기다리던 한 번 누름은 카드가 내려가거나 다른 활동으로 바뀌면 버린다(다음 카드의 프로그램 화면이 열리지 않게)
  useEffect(() => () => clearTimeout(click.current), [activity.id]);
  const dday = recruitDdayLabel(activity, nowMin);
  const thumb = markOf(program);
  const cover = program.cover?.url;
  const host = program.host?.name ?? program.name;
  const period = periodText(activity.period, nowMin);
  const place = placeLine(activity.place);
  const fields = item.fields.filter((f) => !item.reasons.includes(f.name));
  return (
    <article
      // 눌러서 프로그램 화면(시트)을 열었다 닫으면 초점이 카드로 돌아오게 초점을 받을 수 있게 둔다(Tab 순서에는 넣지 않는다)
      tabIndex={-1}
      aria-label={`${activity.name}, ${host}`}
      className={`relative z-1 flex aspect-[9/16] w-full touch-manipulation select-none overflow-hidden rounded-xl text-white shadow-card outline-none ${leaving ? 'animate-queue-fly' : 'animate-in fade-in-0 duration-100'}`}
      style={cover ? undefined : { background: thumb.color }}
      onAnimationEnd={(event) => {
        if (leaving && event.target === event.currentTarget) onLeft();
      }}
      onClick={(event) => {
        if ((event.target as Element).closest('button')) return;
        clearTimeout(click.current);
        if (event.detail > 1) return onLike();
        click.current = setTimeout(onOpen, 250);
      }}
    >
      {cover ? (
        <div
          role="img"
          aria-label={`${program.name} 커버`}
          className="absolute inset-0 bg-accent bg-cover bg-center"
          style={{ backgroundImage: `url(${cover})` }}
        />
      ) : (
        <div className="absolute inset-x-0 top-[18%] grid place-items-center">
          {thumb.logo ? (
            // oxlint-disable-next-line nextjs/no-img-element -- 서버가 준 로고(바깥 주소, 크기가 정해진 작은 그림)
            <img
              src={thumb.logo}
              alt=""
              draggable={false}
              className="size-[76px] rounded-md bg-white object-contain p-2.5 shadow-[0_6px_18px_rgba(0,0,0,.18)]"
            />
          ) : (
            <span
              aria-hidden
              className="grid size-[76px] place-items-center rounded-md bg-white text-[32px] font-bold shadow-[0_6px_18px_rgba(0,0,0,.18)]"
              style={{ color: thumb.color }}
            >
              {thumb.letter}
            </span>
          )}
        </div>
      )}
      <div className="absolute inset-x-[18px] bottom-4 isolate flex flex-col items-start gap-2">
        <div
          aria-hidden
          className="absolute -inset-x-[18px] -bottom-4 -top-10 -z-1 bg-linear-to-b from-black/0 via-black/80 via-30% to-black/85"
        />
        <div className="inline-flex min-w-0 max-w-full items-center gap-[5px] text-caption font-semibold text-white/80 [&_svg]:size-3.5">
          <KindText
            kind={program.kind}
            className="text-caption text-white/80 [&_svg]:size-3.5"
          />
          <span aria-hidden>·</span>
          {thumb.logo && (
            // oxlint-disable-next-line nextjs/no-img-element -- 서버가 준 로고, 16 고정
            <img
              src={thumb.logo}
              alt=""
              draggable={false}
              className="size-4 shrink-0 rounded-[4px] bg-white object-contain dark:bg-background"
            />
          )}
          <span className="truncate">{host}</span>
        </div>
        <h2 className="line-clamp-3 text-[28px] font-bold leading-[1.15] break-keep">
          {activity.name}
        </h2>
        {(period || place || fields.length > 0) && (
          <ul className="flex max-h-[66px] flex-wrap gap-1.5 overflow-hidden">
            {period && (
              <li className={CHIP}>
                <Svg src={TAG_ICON.period} />
                <b className="font-semibold">활동</b>
                {period}
              </li>
            )}
            {place && (
              <li className={CHIP}>
                <Icon name="place" />
                {place}
              </li>
            )}
            {fields.map((field) => (
              <li key={field.id} className={CHIP}>
                <Svg src={TAG_ICON.field} />
                {field.name}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-1 flex w-full items-center justify-between">
          {dday ? (
            <span className="inline-flex h-8 items-center gap-[5px] rounded-full bg-primary px-3 text-caption font-bold text-primary-foreground shadow-primary [&_svg]:size-[15px]">
              <Svg src={FLAG_ICON} />
              {dday}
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
