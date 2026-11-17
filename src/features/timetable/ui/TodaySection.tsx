'use client';

import Link from 'next/link';
import {
  Badge,
  Button,
  Card,
  Icon,
  KINDS,
  Text,
  type ActivityKind,
} from '@dearby/design-system';
import {
  useConfirmedActivities,
  type MyActivity,
} from '@/entities/participation';
import { hostOf } from '@/entities/program';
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
        <Link
          href={timetableHref(activityId)}
          onNavigate={go(timetableHref(activityId))}
          className="relative z-10 inline-flex shrink-0 items-center text-caption font-semibold text-primary"
        >
          고르기
          <Icon name="chevronRight" className="size-4" />
        </Link>
      )}
    </div>
  );
}

/**
 * 오늘 카드 하나(시안 14번): 종류 · 조직(11) · 활동 이름(15/700) · 오늘의 시간과 장소, 오른쪽 위 LIVE / 끝났어요, 아래 지금과 다음.
 * 카드를 누르면 그 활동의 시간표(내 일정). 종류와 조직은 오늘 카드 응답에 없어 내 활동에서 같은 활동을 찾아 쓴다(못 찾으면 그 줄을 뺀다)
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
  const head = program
    ? [KINDS[program.kind as ActivityKind]?.label, hostOf(program).text]
        .filter(Boolean)
        .join(' · ')
    : '';
  return (
    <Card className="relative flex flex-col gap-3 p-4">
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-px">
          {head && (
            <Text as="p" variant="micro" tone="muted" truncate>
              {head}
            </Text>
          )}
          <Text as="p" variant="body" weight="bold" className="leading-[1.4]">
            {/* 카드 전체를 덮는 링크(안의 고르기 · 접속 링크는 위에 올라온다) */}
            <Link
              href={href}
              onNavigate={go(href)}
              className="outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring"
            >
              {block.activityName}
            </Link>
          </Text>
          <Text as="p" variant="caption" tone="muted" tabular>
            {[spanText(block.from, block.to), block.title, place]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1 pt-0.5">
          <MarkBadges block={block} />
          {card.state === 'LIVE' ? (
            <Badge icon="voice">LIVE</Badge>
          ) : card.state === 'ENDED' ? (
            <Badge variant="muted" size="sm">
              끝났어요
            </Badge>
          ) : null}
        </div>
      </div>
      {(card.current || card.next) && (
        <div className="flex flex-col gap-2.5">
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
        </div>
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
    </Card>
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
            className="inline-flex items-center gap-0.5 self-center text-caption font-semibold text-primary"
          >
            오늘 일정 더 보기
            <Icon name="chevronRight" className="size-4" />
          </Link>
        )}
      </section>
    </>
  );
}
