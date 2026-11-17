'use client';

import { useEffect, useRef } from 'react';
import { cn, Text } from '@dearby/design-system';
import { minuteOf, rangeText, type TimetableItem } from '@/entities/timetable';
import { speakerText, type TrackColumn } from '../lib/columns';
import type { TimetableFlow } from '../model/timetable-flow';
import { itemSurface, PickButton } from './ItemParts';

/** 한 시간의 높이(px) */
const HOUR = 140;
const PPM = HOUR / 60;
/** 칸을 시간 줄에서 안쪽으로 들이는 간격(위 · 아래 똑같이). 칸의 위아래 가장자리가 시작 · 끝 줄에서 이만큼씩 안에 있어 칸 높이가 시간과 맞는다 */
const GAP = 2;
/** 시간 열 폭 */
const TIME_COL = 56;

/**
 * 하루 한 장의 격자(계약 02 "격자는 하루를 한 장으로 보여 주는 타임라인"): 가로는 트랙, 세로는 시간이고 칸의 높이는 길이에 비례한다.
 * 왼쪽 시간 열과 위 트랙 머리는 고정이고 나머지를 좌우 · 상하로 민다(격자 상자 안에서 스크롤). 좁은 화면은 트랙 둘쯤과 다음 트랙의 끝이 보인다.
 * 공통 항목과 쉬는 시간은 모든 트랙에 걸치고 옆으로 밀어도 제목이 보인다(제목이 왼쪽에 붙는다). 항목이 없는 시간대의 트랙 칸은 비워 둔다
 */
export function TimetableGrid({ flow }: { flow: TimetableFlow }) {
  const { items, columns, page } = flow;
  const scroller = useRef<HTMLDivElement>(null);
  const starts = items.map((item) => minuteOf(item.start));
  const ends = items.map((item) => minuteOf(item.end));
  const first = Math.floor(Math.min(...starts) / 60) * 60;
  const last = Math.ceil(Math.max(...ends) / 60) * 60;
  const height = (last - first) * PPM;
  const hours = Array.from(
    { length: (last - first) / 60 + 1 },
    (_, index) => first + index * 60,
  );
  const spanning = items.filter(
    (item) => item.kind === 'BREAK' || item.trackIds.length === 0,
  );
  // 칸은 시작 줄에서 GAP 아래에서 시작해 끝 줄 GAP 위에서 끝난다(위아래 대칭). 아주 짧은 칸은 글이 들어갈 최소 높이를 둔다
  const top = (item: TimetableItem) =>
    (minuteOf(item.start) - first) * PPM + GAP;
  const tall = (item: TimetableItem) =>
    Math.max((minuteOf(item.end) - minuteOf(item.start)) * PPM - GAP * 2, 30);

  // 내 일정의 "고르기"로 왔으면 그 시각으로 민다
  const { focus } = flow;
  useEffect(() => {
    if (!focus || focus.pageKey !== page?.key || !scroller.current) return;
    scroller.current.scrollTo({
      top: Math.max((focus.minute - first) * PPM - 8, 0),
    });
  }, [focus, page?.key, first]);

  const template = `${TIME_COL}px repeat(${columns.length}, minmax(140px, 1fr))`;
  return (
    <div
      ref={scroller}
      role="region"
      aria-label="시간표 격자"
      tabIndex={0}
      className="relative max-h-[calc(100dvh-260px)] min-h-[320px] overflow-auto rounded-xl border border-border outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="min-w-full w-max">
        {/* 트랙 머리: 위에 고정 */}
        <div
          className="sticky top-0 z-20 grid border-b border-border bg-background"
          style={{ gridTemplateColumns: template }}
        >
          <div className="sticky left-0 z-10 bg-background" />
          {columns.map((column) => (
            <div key={column.id} className="min-w-0 px-2 py-2.5">
              <Text as="p" variant="innerTitle" className="truncate">
                {column.name}
              </Text>
              {column.place && (
                <Text
                  as="p"
                  variant="caption"
                  tone="muted"
                  className="truncate"
                >
                  {column.place}
                </Text>
              )}
            </div>
          ))}
        </div>
        <div
          className="grid"
          style={{
            gridTemplateColumns: template,
            gridTemplateRows: `${height + 16}px`,
          }}
        >
          {/* 시간 열: 왼쪽에 고정 */}
          <div
            className="sticky left-0 z-10 bg-background"
            style={{ gridColumn: 1, gridRow: 1 }}
            aria-hidden
          >
            {hours.map((minute) => (
              <Text
                key={minute}
                as="span"
                variant="caption"
                tone="muted"
                className="absolute left-2 -translate-y-1/2 tabular-nums"
                style={{ top: (minute - first) * PPM + 8 }}
              >
                {String(Math.floor(minute / 60) % 24).padStart(2, '0')}:00
              </Text>
            ))}
          </div>
          {/* 시간마다 가는 줄 */}
          <div
            className="pointer-events-none relative"
            style={{ gridColumn: '2 / -1', gridRow: 1 }}
            aria-hidden
          >
            {hours.map((minute) => (
              <div
                key={minute}
                className="absolute inset-x-0 border-t border-border/60"
                style={{ top: (minute - first) * PPM + 8 }}
              />
            ))}
          </div>
          {columns.map((column, index) => (
            <TrackCell
              key={column.id}
              column={column}
              index={index}
              flow={flow}
              items={items.filter(
                (item) =>
                  item.kind !== 'BREAK' && item.trackIds.includes(column.id),
              )}
              top={top}
              tall={tall}
            />
          ))}
          {/* 공통 항목 · 쉬는 시간: 모든 트랙에 걸친다 */}
          <div
            className="pointer-events-none relative"
            style={{ gridColumn: '2 / -1', gridRow: 1 }}
          >
            {spanning.map((item) => (
              <div
                key={item.id}
                className="pointer-events-auto absolute inset-x-1"
                style={{ top: top(item) + 8, height: tall(item) }}
              >
                {item.kind === 'BREAK' ? (
                  <div className="flex h-full items-center rounded-xl border border-dashed border-border px-3">
                    <Text
                      as="p"
                      variant="caption"
                      tone="muted"
                      className="sticky left-[64px]"
                    >
                      {item.title} · {rangeText(item.start, item.end)}
                    </Text>
                  </div>
                ) : (
                  <GridCard
                    item={item}
                    flow={flow}
                    height={tall(item)}
                    sticky
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function TrackCell({
  column,
  index,
  flow,
  items,
  top,
  tall,
}: {
  column: TrackColumn;
  index: number;
  flow: TimetableFlow;
  items: TimetableItem[];
  top: (item: TimetableItem) => number;
  tall: (item: TimetableItem) => number;
}) {
  return (
    <div
      className="relative"
      style={{ gridColumn: index + 2, gridRow: 1 }}
      aria-label={column.name}
      role="group"
    >
      {items.map((item) => (
        <div
          key={item.id}
          className="absolute inset-x-1"
          style={{ top: top(item) + 8, height: tall(item) }}
        >
          <GridCard item={item} flow={flow} height={tall(item)} />
        </div>
      ))}
    </div>
  );
}

/** 격자의 칸: 제목 · 발표자(시간이 짧으면 잘린다), 누르면 상세. 담기 단추(더하기 · 체크)는 칸 오른쪽 위 */
function GridCard({
  item,
  flow,
  height,
  sticky = false,
}: {
  item: TimetableItem;
  flow: TimetableFlow;
  /** 칸 높이(px). 짧으면 여백을 줄이고 제목을 한 줄로, 더 짧으면 시각 줄을 뺀다 */
  height: number;
  sticky?: boolean;
}) {
  const short = height < 96;
  const tiny = height < 60;
  const canPick = flow.participant && item.pickable;
  const speakers = speakerText(item);
  return (
    <div
      className={cn(
        // 걸치는 칸은 제목이 왼쪽에 붙어(sticky) 있어 잘라 내지 않는다(overflow가 sticky를 막는다)
        'relative h-full rounded-xl',
        !sticky && 'overflow-hidden',
        itemSurface(item),
      )}
    >
      <button
        type="button"
        onClick={() => flow.open(item)}
        className={cn(
          'flex size-full flex-col items-start gap-0.5 px-3 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring',
          short && 'py-1.5',
          tiny && 'justify-center py-1',
          canPick && 'pr-10',
        )}
      >
        <span
          className={cn(
            'flex max-w-full flex-col gap-0.5',
            sticky && 'sticky left-[64px]',
          )}
        >
          <Text
            as="span"
            variant="innerTitle"
            tone="inherit"
            className={short ? 'line-clamp-1' : 'line-clamp-2'}
          >
            {item.title}
          </Text>
          <Text
            as="span"
            variant="caption"
            tone="inherit"
            className={cn(
              'line-clamp-1',
              tiny && 'sr-only',
              !item.picked && 'text-muted-foreground',
            )}
          >
            {[
              sticky ? (item.label ?? '공통') : null,
              speakers || null,
              rangeText(item.start, item.end),
              item.picked ? '담음' : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </span>
      </button>
      {canPick && (
        <PickButton
          item={item}
          busy={flow.picking === item.id}
          onToggle={() => flow.togglePick(item)}
          className="absolute right-1 top-1"
        />
      )}
    </div>
  );
}
