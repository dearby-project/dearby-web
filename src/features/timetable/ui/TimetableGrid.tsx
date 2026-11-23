'use client';

import { useEffect, useRef } from 'react';
import { cn, Text } from '@dearby/design-system';
import { minuteOf, rangeText, type TimetableItem } from '@/entities/timetable';
import { speakerText, type TrackColumn } from '../lib/columns';
import type { TimetableFlow } from '../model/timetable-flow';
import { trackPill } from '../lib/trackTone';
import { itemSurface, PickButton } from './ItemParts';

/** 한 시간의 높이(px) */
const HOUR = 140;
const PPM = HOUR / 60;
/** 카드를 시간 경계에서 안쪽으로 들이는 간격(위 · 아래 똑같이 3px, 카드 사이 6px). 카드의 위아래 가장자리가 시작 · 끝 시각에서 이만큼씩 안에 있어 높이가 시간과 맞는다 */
const GAP = 3;
/** 시간 열 폭 */
const TIME_COL = 52;
/** 카드 · 면의 모서리(1세대 시간표) */
const RADIUS = 'rounded-[14px]';
/** 쉬는 시간 띠 · 빈 칸의 옅은 면(글자색의 4~5%라 라이트 · 다크 모두 바탕 위에서 옅게 보인다) */
const FILL = 'bg-foreground/[0.05]';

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
    Math.max((minuteOf(item.end) - minuteOf(item.start)) * PPM - GAP * 2, 32);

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
      className="relative max-h-[calc(100dvh-260px)] min-h-[320px] overflow-auto rounded-[14px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="min-w-full w-max">
        {/* 트랙 머리: 위에 고정 */}
        <div
          className="sticky top-0 z-20 grid bg-background pb-1"
          style={{ gridTemplateColumns: template }}
        >
          <div className="sticky left-0 z-10 bg-background" />
          {columns.map((column, index) => (
            <div key={column.id} className="min-w-0 px-[3px] py-1">
              <div className={cn('rounded-[10px] px-2 py-1', trackPill(index))}>
                <Text
                  as="p"
                  variant="innerTitle"
                  tone="inherit"
                  className="truncate"
                >
                  {column.name}
                </Text>
                {column.place && (
                  <Text
                    as="p"
                    variant="caption"
                    tone="inherit"
                    className="truncate opacity-80"
                  >
                    {column.place}
                  </Text>
                )}
              </div>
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
                className="absolute left-2 font-semibold tabular-nums"
                style={{ top: (minute - first) * PPM + 8 + GAP + 2 }}
              >
                {String(Math.floor(minute / 60) % 24).padStart(2, '0')}:00
              </Text>
            ))}
          </div>
          {columns.map((column, index) => (
            <TrackCell
              key={column.id}
              column={column}
              index={index}
              flow={flow}
              covered={spanning}
              span={[first, last]}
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
                className="pointer-events-auto absolute inset-x-[3px]"
                style={{ top: top(item) + 8, height: tall(item) }}
              >
                {item.kind === 'BREAK' ? (
                  <div
                    className={cn(
                      'flex h-full items-center justify-center px-3',
                      RADIUS,
                      FILL,
                    )}
                  >
                    {/* 가운데에 두되 옆으로 밀면 왼쪽 가장자리에 붙어 이름이 보인다 */}
                    <Text
                      as="p"
                      variant="caption"
                      tone="muted"
                      className="sticky left-[60px] text-center"
                    >
                      <span className="font-semibold">{item.title}</span> ·{' '}
                      {rangeText(item.start, item.end)}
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
  covered,
  span,
  top,
  tall,
}: {
  column: TrackColumn;
  index: number;
  flow: TimetableFlow;
  items: TimetableItem[];
  /** 모든 트랙에 걸쳐 이 칸도 차지하는 항목(공통 · 쉬는 시간) */
  covered: TimetableItem[];
  /** 격자가 다루는 시각 범위(분) */
  span: [number, number];
  top: (item: TimetableItem) => number;
  tall: (item: TimetableItem) => number;
}) {
  // 이 트랙에 항목이 없는 시간대는 옅은 둥근 면으로 비워 둔다
  const taken = [...items, ...covered]
    .map((item) => [minuteOf(item.start), minuteOf(item.end)] as const)
    .sort((a, b) => a[0] - b[0]);
  const empties: [number, number][] = [];
  let cursor = span[0];
  for (const [from, to] of taken) {
    if (from - cursor >= 15) empties.push([cursor, from]);
    cursor = Math.max(cursor, to);
  }
  if (span[1] - cursor >= 15) empties.push([cursor, span[1]]);
  return (
    <div
      className="relative"
      style={{ gridColumn: index + 2, gridRow: 1 }}
      aria-label={column.name}
      role="group"
    >
      {empties.map(([from, to]) => (
        <div
          key={from}
          aria-hidden
          className={cn(
            'absolute inset-x-[3px]',
            RADIUS,
            'bg-foreground/[0.04]',
          )}
          style={{
            top: (from - span[0]) * PPM + 8 + GAP,
            height: (to - from) * PPM - GAP * 2,
          }}
        />
      ))}
      {items.map((item) => (
        <div
          key={item.id}
          className="absolute inset-x-[3px]"
          style={{ top: top(item) + 8, height: tall(item) }}
        >
          <GridCard
            item={item}
            flow={flow}
            height={tall(item)}
            column={column}
            tone={index}
          />
        </div>
      ))}
    </div>
  );
}

/**
 * 격자의 카드(1세대 모양): 작은 트랙 알약 → 제목(굵게) → 발표자. 낮으면 발표자 → 분야 → 알약 순으로 뺀다. 누르면 상세.
 * 담기 단추(더하기 · 체크)는 카드 오른쪽 위. 담은 카드는 청록 채움 + "담음" 글자, 공통 항목은 민트 면
 */
function GridCard({
  item,
  flow,
  height,
  column,
  tone,
  sticky = false,
}: {
  item: TimetableItem;
  flow: TimetableFlow;
  /** 카드 높이(px) */
  height: number;
  column?: TrackColumn;
  /** 트랙 알약 색의 열 순서 */
  tone?: number;
  sticky?: boolean;
}) {
  const showSpeaker = height >= 112;
  const showTags = height >= 84;
  const showPill = height >= 62;
  const compact = height < 84;
  const canPick = flow.participant && item.pickable;
  const speakers = speakerText(item);
  const pillName = sticky ? (item.label ?? '공통') : column?.name;
  const pillPlace = sticky ? null : column?.place;
  const tags = item.tags.slice(0, 2);
  const chip = 'max-w-full min-w-0 truncate rounded-full px-2 py-0.5';
  return (
    <div
      className={cn(
        // 걸치는 카드는 제목이 왼쪽에 붙어(sticky) 있어 잘라 내지 않는다(overflow가 sticky를 막는다)
        'relative h-full',
        RADIUS,
        !sticky && 'overflow-hidden',
        itemSurface(item),
      )}
    >
      <button
        type="button"
        onClick={() => flow.open(item)}
        className={cn(
          'flex size-full flex-col items-start gap-1 p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring',
          compact && 'justify-center gap-0.5 px-3 py-1.5',
          canPick && 'pr-10',
        )}
      >
        <span
          className={cn(
            'flex max-w-full flex-col items-start gap-1',
            compact && 'gap-0.5',
            sticky && 'sticky left-[60px]',
          )}
        >
          {showPill && pillName && (
            <span className="flex max-w-full flex-nowrap items-center gap-1 overflow-hidden">
              <Text
                as="span"
                variant="caption"
                tone="inherit"
                weight="semibold"
                className={cn(
                  chip,
                  'flex shrink-0',
                  sticky || tone === undefined
                    ? 'bg-foreground/[0.08]'
                    : trackPill(tone),
                )}
              >
                {/* 이름은 줄지 않고 장소가 먼저 잘린다 */}
                <span className="shrink-0">{pillName}</span>
                {pillPlace && (
                  <span className="min-w-0 truncate font-normal opacity-80">
                    {`\u00a0· ${pillPlace}`}
                  </span>
                )}
              </Text>
              {showTags &&
                tags.map((tag) => (
                  <Text
                    key={tag}
                    as="span"
                    variant="caption"
                    tone="inherit"
                    className={cn(chip, 'bg-foreground/[0.08]')}
                  >
                    {tag}
                  </Text>
                ))}
            </span>
          )}
          <Text
            as="span"
            variant="innerTitle"
            tone="inherit"
            weight="bold"
            className={compact ? 'line-clamp-1' : 'line-clamp-2'}
          >
            {item.title}
          </Text>
          {showSpeaker && speakers && (
            <Text
              as="span"
              variant="caption"
              tone="inherit"
              className={cn(
                'line-clamp-1',
                !item.picked && 'text-muted-foreground',
              )}
            >
              {speakers}
            </Text>
          )}
          {/* 화면 읽기 이름: 시각 · 발표자 · 담음 상태는 카드가 낮아 보이지 않아도 읽힌다 */}
          <span className="sr-only">
            {[
              rangeText(item.start, item.end),
              speakers || null,
              item.picked ? '담음' : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </span>
      </button>
      {item.picked && (
        // 색만으로 구분하지 않도록 담은 카드에는 글자 표시도 둔다(높이가 낮으면 체크 아이콘이 대신한다)
        <Text
          as="span"
          variant="caption"
          tone="inherit"
          weight="semibold"
          aria-hidden
          className="pointer-events-none absolute bottom-1.5 right-3 opacity-90"
        >
          {height >= 96 ? '담음' : ''}
        </Text>
      )}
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
