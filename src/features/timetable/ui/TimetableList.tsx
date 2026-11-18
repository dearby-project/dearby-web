'use client';

import { useEffect, useRef } from 'react';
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
import { itemTrackText, speakerText } from '../lib/columns';
import type { TimetableFlow } from '../model/timetable-flow';
import { itemSurface, PickButton } from './ItemParts';

/**
 * 시간 순서의 목록(계약 02 "목록에는 항목마다 트랙, 시각, 제목, 발표자 이름과 직함, 소개의 앞부분"): 왼쪽 시각, 오른쪽 칸.
 * 쉬는 시간은 제목과 시각만. 담은 항목은 청록 채움이고, 골라 담는 항목에는 담기 단추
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
    <ol ref={listRef} className="flex flex-col gap-2.5">
      {items.map((item) => (
        <li key={item.id} data-item={item.id} className="flex gap-3">
          <Text
            as="span"
            variant="caption"
            tone="muted"
            className="w-11 shrink-0 pt-3 tabular-nums"
          >
            {item.start.time}
          </Text>
          {item.kind === 'BREAK' ? (
            <div className="flex-1 rounded-xl border border-dashed border-border px-4 py-3">
              <Text as="p" variant="body" tone="muted">
                {item.title} · {rangeText(item.start, item.end)}
              </Text>
            </div>
          ) : (
            <ListCard item={item} flow={flow} />
          )}
        </li>
      ))}
    </ol>
  );
}

function ListCard({
  item,
  flow,
}: {
  item: TimetableItem;
  flow: TimetableFlow;
}) {
  const canPick = flow.participant && item.pickable;
  const speakers = item.speakers
    .map((speaker) =>
      speaker.affiliation
        ? `${speaker.name} · ${speaker.affiliation}`
        : speaker.name,
    )
    .join(', ');
  const place = placeText(item.place);
  return (
    <div
      className={cn('relative min-w-0 flex-1 rounded-xl', itemSurface(item))}
    >
      <button
        type="button"
        onClick={() => flow.open(item)}
        className={cn(
          'flex w-full flex-col items-start gap-1 px-4 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl',
          canPick && 'pr-12',
        )}
      >
        <Text
          as="span"
          variant="caption"
          tone="inherit"
          weight="semibold"
          className={item.picked ? '' : 'text-accent-foreground'}
        >
          {[
            itemTrackText(item, flow.trackNames),
            rangeText(item.start, item.end),
            place,
            item.picked ? '담음' : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        </Text>
        <Text as="span" variant="innerTitle" tone="inherit">
          {item.title}
        </Text>
        {speakers && (
          <Text
            as="span"
            variant="caption"
            tone="inherit"
            className={item.picked ? '' : 'text-muted-foreground'}
          >
            {speakers}
          </Text>
        )}
        {item.description && (
          <Text
            as="span"
            variant="caption"
            tone="inherit"
            className={cn(
              'line-clamp-2',
              !item.picked && 'text-muted-foreground',
            )}
          >
            {item.description}
          </Text>
        )}
      </button>
      {canPick && (
        <PickButton
          item={item}
          busy={flow.picking === item.id}
          onToggle={() => flow.togglePick(item)}
          className="absolute right-2 top-2"
        />
      )}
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
          <div key={day} className="flex flex-col gap-2.5">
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
            <ol className="flex flex-col gap-2.5">
              {entries.map((entry, index) => (
                <li
                  // 같은 시간대의 고르기와 항목이 섞여 시각과 자리로 둔다
                  key={`${entry.item?.id ?? 'choice'}-${minuteOf(entry.start)}-${index}`}
                  className="flex gap-3"
                >
                  <Text
                    as="span"
                    variant="caption"
                    tone="muted"
                    className="w-11 shrink-0 pt-3 tabular-nums"
                  >
                    {entry.start.time}
                  </Text>
                  {entry.type === 'CHOICE' ? (
                    <div className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-card">
                      <div className="min-w-0 flex-1">
                        <Text as="p" variant="innerTitle">
                          아직 고르지 않았어요
                        </Text>
                        <Text as="p" variant="caption" tone="muted">
                          고를 항목 {entry.count}개 · {entryRange(entry)}
                        </Text>
                      </div>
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
                    </div>
                  ) : entry.item?.kind === 'BREAK' ? (
                    <div className="flex-1 rounded-xl border border-dashed border-border px-4 py-3">
                      <Text as="p" variant="body" tone="muted">
                        {entry.item.title} · {entryRange(entry)}
                      </Text>
                    </div>
                  ) : (
                    entry.item && (
                      <button
                        type="button"
                        onClick={() => entry.item && flow.open(entry.item)}
                        className={cn(
                          'flex min-w-0 flex-1 flex-col items-start gap-1 rounded-xl px-4 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          itemSurface(entry.item),
                        )}
                      >
                        <Text as="span" variant="innerTitle" tone="inherit">
                          {entry.item.title}
                        </Text>
                        <Text
                          as="span"
                          variant="caption"
                          tone="inherit"
                          className={
                            entry.item.picked ? '' : 'text-muted-foreground'
                          }
                        >
                          {[
                            itemTrackText(entry.item, flow.trackNames),
                            entryRange(entry),
                            placeText(entry.item.place),
                            speakerText(entry.item) || null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </Text>
                        {entry.overlapping && (
                          <Badge variant="destructive" size="sm">
                            겹쳐요
                          </Badge>
                        )}
                      </button>
                    )
                  )}
                </li>
              ))}
            </ol>
          </div>
        );
      })}
    </section>
  );
}
