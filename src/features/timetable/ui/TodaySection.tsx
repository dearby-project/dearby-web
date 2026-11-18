'use client';

import Link from 'next/link';
import { Badge, Button, Icon, Text } from '@dearby/design-system';
import {
  ActivityListCard,
  useConfirmedActivities,
  type CardLine,
  type MyActivity,
} from '@/entities/participation';
import {
  dateText,
  entryRange,
  placeText,
  seoulToday,
  spanText,
  useMyTimetable,
  useTodayTimetable,
  type MineEntry,
  type TodayCard,
} from '@/entities/timetable';
import { startNavigation } from '@/shared/lib';
import { useHolidaysIn } from '../model/schedule-marks';
import { CancelledCard, HolidayNotes, MarkBadges } from './ChangeNotes';
import { timetableHref } from './TimetableSummary';

/** 오늘 카드는 둘까지(나머지는 "오늘 일정 더 보기"로 내 시간표) */
const SHOWN = 2;
export const MY_TIMETABLE_PATH = '/timetable';

const go = (href: string) => () => startNavigation(href);

/** 지금 · 다음 줄: 고를 것이 남은 시간대는 제목 없이 "고를 항목 n개"와 고르기 */
function EntryLine({
  tag,
  entry,
  activityId,
}: {
  tag: '지금' | '다음';
  entry: MineEntry;
  activityId: string;
}) {
  const place = entry.item ? placeText(entry.item.place) : null;
  return (
    <div className="flex items-start gap-2.5">
      <Badge
        variant={tag === '지금' ? 'mint' : 'outline'}
        size="sm"
        className="mt-0.5 w-9 shrink-0"
      >
        {tag}
      </Badge>
      <div className="min-w-0 flex-1">
        <Text as="p" variant="innerTitle">
          {entry.type === 'CHOICE'
            ? `고를 항목 ${entry.count}개`
            : (entry.item?.title ?? '')}
        </Text>
        <Text as="p" variant="caption" tone="muted">
          {[
            entryRange(entry),
            entry.type === 'CHOICE' ? '아직 고르지 않음' : place,
          ]
            .filter(Boolean)
            .join(' · ')}
        </Text>
      </div>
      {entry.type === 'CHOICE' && (
        // 카드와 따로 눌리는 단추(44 높이): 카드는 시간표로, 이 단추는 시간표의 고르기 화면으로 간다
        <Button
          asChild
          variant="mint"
          size="sm"
          className="relative z-10 -my-1.5 h-11 shrink-0"
        >
          <Link
            href={timetableHref(activityId)}
            onNavigate={go(timetableHref(activityId))}
          >
            고르기
            <Icon name="chevronRight" className="size-4" />
          </Link>
        </Button>
      )}
    </div>
  );
}

/**
 * 오늘 카드 하나(시안 "홈의 내 활동: 목록 행 카드"): 왼쪽 열에 종류 · 썸네일 · 진행 중이면 LIVE, 글 열에 조직 · 이름 · 오늘의 시간과 장소 줄,
 * 구분선 아래 지금과 다음. 카드를 누르면 그 활동의 시간표(내 일정). 종류 · 조직 · 썸네일은 오늘 카드 응답에 없어 내 활동에서 같은 활동의 프로그램을 찾아 쓴다
 * (아직 못 받았거나 못 찾으면 활동 이름만 든 빈 프로그램으로 그린다)
 */
function TodayCardView({
  card,
  program,
}: {
  card: TodayCard;
  program?: MyActivity['activity']['program'];
}) {
  const { block } = card;
  const href = timetableHref(block.activityId);
  const place = placeText(block.place);
  // 하루 안의 일정이면 시각만("10:00 ~ 18:00"), 며칠에 걸치면 날짜까지
  const sameDay =
    block.from && (!block.to || block.to.date === block.from.date);
  const when =
    sameDay && block.from?.time
      ? `${block.from.time}${block.to?.time ? ` ~ ${block.to.time}` : ''}`
      : spanText(block.from, block.to);
  const lines: CardLine[] = [
    ...(when
      ? [
          {
            icon: 'clock' as const,
            label: '오늘',
            value: [when, block.title].filter(Boolean).join(' · '),
          },
        ]
      : []),
    ...(place ? [{ icon: 'place' as const, label: '장소', value: place }] : []),
  ];
  const badges = (
    <>
      <MarkBadges block={block} />
      {card.state === 'ENDED' && (
        <Badge variant="muted" size="sm">
          끝났어요
        </Badge>
      )}
    </>
  );
  return (
    <ActivityListCard
      program={
        program ??
        ({
          name: block.activityName,
          kind: undefined,
          host: null,
          organization: null,
          cover: null,
          logo: null,
          brandColor: null,
        } as unknown as MyActivity['activity']['program'])
      }
      live={card.state === 'LIVE'}
      title={
        /* 카드 전체를 덮는 링크(안의 고르기 · 접속 링크는 위에 올라온다) */
        <Link
          href={href}
          onNavigate={go(href)}
          className="outline-none after:absolute after:inset-0 after:rounded-lg after:transition-colors hover:after:bg-foreground/5 active:after:bg-foreground/10 focus-visible:after:ring-2 focus-visible:after:ring-ring"
        >
          {block.activityName}
        </Link>
      }
      badge={<div className="flex flex-col items-end gap-1">{badges}</div>}
      lines={lines}
      footer={
        (card.current ||
          card.next ||
          (card.state === 'BEFORE' && block.onlineUrl)) && (
          <>
            {card.current && (
              <EntryLine
                tag="지금"
                entry={card.current}
                activityId={block.activityId}
              />
            )}
            {card.next && (
              <EntryLine
                tag="다음"
                entry={card.next}
                activityId={block.activityId}
              />
            )}
            {card.state === 'BEFORE' && block.onlineUrl && (
              <Button
                asChild
                variant="mint"
                size="sm"
                icon="link"
                className="relative z-10 self-start"
              >
                <a href={block.onlineUrl} target="_blank" rel="noreferrer">
                  접속 링크 열기
                </a>
              </Button>
            )}
          </>
        )
      }
    />
  );
}

/**
 * 홈 맨 위의 "오늘 시간표" 빠른 단추와 "오늘" 묶음(계약 02 "홈의 오늘과 내 활동", GET /v1/timetables/me/today).
 * 오늘 걸친 칸(cards)이 없으면 둘 다 없다. 단추는 진행 중이면 LIVE가 붙고, 오늘 활동이 하나면 그 활동의 시간표, 여럿이면 내 시간표로 간다.
 * 카드는 둘까지이고 나머지는 "오늘 일정 더 보기"
 */
export function TodaySection() {
  const { data } = useTodayTimetable();
  const today = data?.date || seoulToday();
  // 오늘 걸친 쉬는 날, 오늘 취소한 회차(오늘 카드에는 오지 않아 내 시간표의 오늘에서 고른다, 서버 #267)
  const holidays = useHolidaysIn(today, today);
  const todayBlocks = useMyTimetable(today, today);
  const cancelled = (todayBlocks.data?.blocks ?? []).filter(
    (block) => block.cancelled,
  );
  const cards = data?.cards ?? [];
  const confirmed = useConfirmedActivities();
  if (cards.length === 0 && cancelled.length === 0 && holidays.length === 0)
    return null;
  const live = cards.some((card) => card.state === 'LIVE');
  const programs = new Map(
    (confirmed.data ?? []).map((mine) => [
      mine.activityId,
      mine.activity.program,
    ]),
  );
  const activities = new Set(cards.map((card) => card.block.activityId));
  const quick =
    activities.size === 1
      ? timetableHref(cards[0].block.activityId)
      : MY_TIMETABLE_PATH;
  return (
    <>
      {cards.length > 0 && (
        <Button
          asChild
          variant="mint"
          size="lg"
          icon="timetable"
          className="w-full"
        >
          <Link href={quick} onNavigate={go(quick)}>
            오늘 시간표
            {live && (
              <Badge size="sm" className="ml-0.5">
                LIVE
              </Badge>
            )}
          </Link>
        </Button>
      )}
      <section aria-labelledby="home-today" className="flex flex-col gap-2.5">
        <Text
          id="home-today"
          as="h3"
          variant="subtitle"
          className="flex items-baseline gap-2"
        >
          오늘
          <Text as="span" variant="caption" tone="muted" weight="regular">
            {dateText(today)}
          </Text>
        </Text>
        <HolidayNotes items={holidays} className="flex flex-col gap-2" />
        {cards.slice(0, SHOWN).map((card) => (
          <TodayCardView
            key={`${card.block.activityId}:${card.block.scheduleId ?? ''}:${card.block.from?.date ?? ''}`}
            card={card}
            program={programs.get(card.block.activityId)}
          />
        ))}
        {cancelled.map((block) => (
          <CancelledCard
            key={`${block.activityId}:${block.scheduleId ?? ''}`}
            block={block}
          />
        ))}
        {cards.length > SHOWN && (
          <Link
            href={MY_TIMETABLE_PATH}
            onNavigate={go(MY_TIMETABLE_PATH)}
            className="inline-flex items-center gap-0.5 self-center text-caption font-semibold text-accent-foreground"
          >
            오늘 일정 더 보기
            <Icon name="chevronRight" className="size-4" />
          </Link>
        )}
      </section>
    </>
  );
}
