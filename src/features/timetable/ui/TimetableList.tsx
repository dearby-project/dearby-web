'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { Badge, Button, cn, Text } from '@dearby/design-system';
import {
  entryRange,
  minuteOf,
  pageLabel,
  placeText,
  rangeText,
  type MineBlock,
  type TimetableItem,
} from '@/entities/timetable';
import { itemTrackText } from '../lib/columns';
import { trackIndexOf, trackPill } from '../lib/trackTone';
import type { TimetableFlow } from '../model/timetable-flow';
import { PickButton } from './ItemParts';

/**
 * 시간 순서의 목록(계약 02 "목록 보기의 모양은 1세대 활동 상세의 '행사 일정'처럼 점을 잇는 선"): 한 줄 = 항목 하나.
 * 왼쪽 시간, 가운데 청록 점(점끼리 가는 세로선으로 잇는다), 오른쪽 제목과 그 아래 트랙 알약 · 발표자. 카드 면 · 테두리 · 줄 구분선은 없다.
 * 쉬는 시간은 옅은 제목 + 속 빈 점, 담은 항목은 체크 든 채운 점. 담기 단추는 줄 오른쪽 끝, 줄을 누르면 상세
 */
export function TimetableList({ flow }: { flow: TimetableFlow }) {
  const listRef = useRef<HTMLOListElement>(null);
  const { focus, page, items } = flow;
  // 내 일정의 "고르기"로 왔으면 그 시각의 첫 항목으로 내린다
  useEffect(() => {
    if (!focus || focus.pageKey !== page?.key) return;
    const target = items.find((item) => minuteOf(item.start) >= focus.minute);
    if (target)
      listRef.current
        ?.querySelector(`[data-item="${target.id}"]`)
        ?.scrollIntoView({ block: 'start' });
  }, [focus, page?.key, items]);

  return (
    <ol ref={listRef} className="flex flex-col">
      {items.map((item, index) => (
        <li key={item.id} data-item={item.id}>
          <DotRow
            time={dashed(rangeText(item.start, item.end))}
            first={index === 0}
            last={index === items.length - 1}
            dot={
              item.kind === 'BREAK'
                ? 'hollow'
                : item.picked
                  ? 'picked'
                  : 'filled'
            }
            title={item.title}
            quiet={item.kind === 'BREAK'}
            onOpen={item.kind === 'BREAK' ? undefined : () => flow.open(item)}
            action={
              flow.participant &&
              item.pickable && <ListPick item={item} flow={flow} />
            }
            sub={
              item.kind === 'BREAK' ? null : <ItemSub item={item} flow={flow} />
            }
          />
        </li>
      ))}
    </ol>
  );
}

/** 점 · 선 줄 하나의 담기 단추(담은 항목은 점이 체크라 단추도 청록 글자) */
function ListPick({
  item,
  flow,
}: {
  item: TimetableItem;
  flow: TimetableFlow;
}) {
  return (
    <PickButton
      item={item}
      busy={flow.picking === item.id}
      onToggle={() => flow.togglePick(item)}
      className={item.picked ? 'text-accent-foreground hover:bg-accent' : ''}
    />
  );
}

/** 제목 아래 옅은 작은 글: 트랙 알약(격자와 같은 색) · 발표자 · 장소, 소개의 앞부분 */
function ItemSub({
  item,
  flow,
  track = true,
}: {
  item: TimetableItem;
  flow: TimetableFlow;
  track?: boolean;
}) {
  const speakers = item.speakers
    .map((speaker) =>
      speaker.affiliation
        ? `${speaker.name} · ${speaker.affiliation}`
        : speaker.name,
    )
    .join(', ');
  const place = placeText(item.place);
  const tone =
    item.trackIds.length > 0 ? trackIndexOf(flow, item.trackIds[0]) : null;
  const pill = itemTrackText(item, flow.trackNames);
  const rest = [speakers || null, place].filter(Boolean).join(' · ');
  if (!track && !rest && !item.description) return null;
  return (
    <>
      {((track && pill) || rest) && (
        <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
          {track && pill && (
            <Text
              as="span"
              variant="caption"
              tone="inherit"
              weight="semibold"
              className={cn(
                'rounded-full px-2 py-0.5',
                tone === null ? 'bg-foreground/[0.08]' : trackPill(tone),
              )}
            >
              {pill}
            </Text>
          )}
          {rest && (
            <Text as="span" variant="caption" tone="muted">
              {rest}
            </Text>
          )}
        </span>
      )}
      {item.description && (
        <Text as="span" variant="caption" tone="muted" className="line-clamp-1">
          {item.description}
        </Text>
      )}
    </>
  );
}

/** 시각 범위의 물결(~)을 1세대 모양의 가운뎃줄(–)로 */
const dashed = (range: string) => range.replace(/\s*~\s*/, ' – ');

const DOT_TOP = 11;

/**
 * 점을 잇는 선의 한 줄. 점 칸의 세로선은 줄과 줄을 이어 하나로 보인다(첫 점 위와 마지막 점 아래는 선 없음).
 * onOpen이 없으면(쉬는 시간 · 고르기) 누르는 면이 아니다
 */
function DotRow({
  time,
  first,
  last,
  dot,
  title,
  quiet = false,
  sub,
  onOpen,
  action,
  extra,
}: {
  time: string;
  first: boolean;
  last: boolean;
  dot: 'filled' | 'hollow' | 'picked';
  title: string;
  quiet?: boolean;
  sub?: ReactNode;
  onOpen?: () => void;
  action?: ReactNode;
  extra?: ReactNode;
}) {
  const body = (
    <>
      <Text
        as="span"
        variant="caption"
        tone="muted"
        className="w-[92px] shrink-0 pt-[10px] tabular-nums"
      >
        {time}
      </Text>
      <span aria-hidden className="relative w-4 shrink-0 self-stretch">
        {!(first && last) && (
          <span
            className="absolute left-1/2 w-px -translate-x-1/2 bg-border"
            style={{
              top: first ? DOT_TOP + 4 : 0,
              bottom: last ? `calc(100% - ${DOT_TOP + 4}px)` : 0,
            }}
          />
        )}
        {dot === 'picked' ? (
          <svg
            viewBox="0 0 16 16"
            className="absolute left-0 text-accent-foreground"
            style={{ top: DOT_TOP - 4, width: 16, height: 16 }}
          >
            <circle cx="8" cy="8" r="8" fill="currentColor" />
            <path
              d="M4.6 8.3l2.3 2.3 4.5-4.6"
              fill="none"
              stroke="var(--background)"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : (
          <span
            className={cn(
              'absolute left-1/2 size-2 -translate-x-1/2 rounded-full',
              dot === 'filled'
                ? 'bg-accent-foreground'
                : 'border-[1.5px] border-accent-foreground bg-background',
            )}
            style={{ top: DOT_TOP }}
          />
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col items-start gap-1 pb-4 pt-2 text-left">
        <Text
          as="span"
          variant="innerTitle"
          tone={quiet ? 'muted' : 'inherit'}
          weight={quiet ? 'regular' : 'semibold'}
        >
          {title}
        </Text>
        {sub}
        {extra}
      </span>
    </>
  );
  return (
    <div className="flex items-start gap-1">
      {onOpen ? (
        <button
          type="button"
          onClick={onOpen}
          className="flex min-w-0 flex-1 gap-2 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {body}
        </button>
      ) : (
        <div className="flex min-w-0 flex-1 gap-2">{body}</div>
      )}
      {action && <div className="shrink-0 pt-0.5">{action}</div>}
    </div>
  );
}

/**
 * "내 일정"(확정된 참가자): 트랙을 나누지 않은 한 줄 타임라인. 전체 시간(칸)마다 머리를 두고, 내 항목(공통 · 내 트랙 · 담은 것)과
 * 고를 것이 남은 시간대("고를 항목 n개 · 고르기", 제목은 보이지 않는다)를 시각 순서로. 다른 내 항목과 겹치면 "겹쳐요"
 */
export function MineTimeline({ flow }: { flow: TimetableFlow }) {
  const blocks = flow.mine?.blocks ?? [];
  if (blocks.every((block) => block.entries.length === 0))
    return (
      <Text as="p" variant="body" tone="muted" className="py-10 text-center">
        아직 내 일정이 없어요. 전체에서 들을 항목을 담아 보세요
      </Text>
    );
  return (
    <div className="flex flex-col gap-6">
      {blocks.map((block) => (
        <MineBlockList
          key={`${block.scheduleId ?? 'p'}:${block.from?.date ?? ''}`}
          block={block}
          flow={flow}
          headed={blocks.length > 1}
        />
      ))}
    </div>
  );
}

function MineBlockList({
  block,
  flow,
  headed,
}: {
  block: MineBlock;
  flow: TimetableFlow;
  headed: boolean;
}) {
  const days = [...new Set(block.entries.map((entry) => entry.start.day))];
  return (
    <section className="flex flex-col gap-2.5">
      {days.map((day) => {
        const entries = block.entries.filter(
          (entry) => entry.start.day === day,
        );
        const date = entries.find((entry) => entry.startAt)?.startAt?.date;
        return (
          <div key={day} className="flex flex-col gap-1.5">
            {(headed || days.length > 1) && (
              <Text as="h3" variant="rowTitle">
                {pageLabel({
                  key: '',
                  section: { ...block, items: [] },
                  day,
                  date: date ?? null,
                  items: [],
                })}
              </Text>
            )}
            <ol className="flex flex-col">
              {entries.map((entry, index) => {
                const common = {
                  time: dashed(entryRange(entry)),
                  first: index === 0,
                  last: index === entries.length - 1,
                };
                return (
                  <li
                    // 같은 시간대의 고르기와 항목이 섞여 시각과 자리로 둔다
                    key={`${entry.item?.id ?? 'choice'}-${minuteOf(entry.start)}-${index}`}
                  >
                    {entry.type === 'CHOICE' || !entry.item ? (
                      <DotRow
                        {...common}
                        dot="hollow"
                        title="아직 고르지 않았어요"
                        sub={
                          <Text as="span" variant="caption" tone="muted">
                            고를 항목 {entry.count}개
                          </Text>
                        }
                        action={
                          <Button
                            variant="mint"
                            size="sm"
                            onClick={() =>
                              flow.choose(
                                block.scheduleId,
                                day,
                                minuteOf(entry.start),
                              )
                            }
                          >
                            고르기
                          </Button>
                        }
                      />
                    ) : (
                      <DotRow
                        {...common}
                        dot={
                          entry.item.kind === 'BREAK'
                            ? 'hollow'
                            : entry.item.picked
                              ? 'picked'
                              : 'filled'
                        }
                        title={entry.item.title}
                        quiet={entry.item.kind === 'BREAK'}
                        onOpen={
                          entry.item.kind === 'BREAK'
                            ? undefined
                            : () => entry.item && flow.open(entry.item)
                        }
                        sub={
                          entry.item.kind === 'BREAK' ? null : (
                            <ItemSub item={entry.item} flow={flow} />
                          )
                        }
                        extra={
                          entry.overlapping && (
                            <Badge variant="destructive" size="sm">
                              겹쳐요
                            </Badge>
                          )
                        }
                      />
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        );
      })}
    </section>
  );
}
