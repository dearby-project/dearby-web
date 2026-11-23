'use client';

import Link from 'next/link';
import { Badge, Button } from '@dearby/design-system';
import {
  seoulToday,
  useMyTimetable,
  useTodayTimetable,
} from '@/entities/timetable';
import { startNavigation, useNow } from '@/shared/lib';
import { nowMinute } from '@/entities/activity';
import { useHolidaysIn } from '../model/schedule-marks';
import { CancelledCard, HolidayNotes } from './ChangeNotes';
import { LiveCard } from './LiveCard';
import { timetableHref } from './TimetableSummary';

export const MY_TIMETABLE_PATH = '/timetable';

const go = (href: string) => () => startNavigation(href);

/**
 * 홈 맨 위의 "오늘 시간표" 빠른 단추와 Live 카드(계약 02 "홈의 오늘과 내 활동" · "Live 카드", GET /v1/timetables/me/today).
 * 단추는 오늘 걸친 칸(cards)이 있을 때만 두고, 진행 중이면 LIVE가 붙고, 오늘 활동이 하나면 그 활동의 시간표, 여럿이면 내 시간표로 간다.
 * 카드는 지금 진행 중(LIVE)인 활동만 잠금 화면 모양으로 쌓는다(없으면 자리도 없다). 그 활동도 아래 내 활동 줄에 그대로 남고 로고 아래에 LIVE 표시가 붙는다.
 * 남은 시간은 홈의 다른 시각 글과 같게 1분마다 갱신한다. 오늘 쉬는 날 · 취소한 회차는 그대로 한 줄 · 카드로 알린다
 */
export function TodaySection() {
  const { data } = useTodayTimetable();
  const today = data?.date || seoulToday();
  const nowMin = nowMinute(useNow(60_000));
  // 오늘 걸친 쉬는 날, 오늘 취소한 회차(오늘 카드에는 오지 않아 내 시간표의 오늘에서 고른다, 서버 #267)
  const holidays = useHolidaysIn(today, today);
  const todayBlocks = useMyTimetable(today, today);
  const cancelled = (todayBlocks.data?.blocks ?? []).filter(
    (block) => block.cancelled,
  );
  const cards = data?.cards ?? [];
  if (cards.length === 0 && cancelled.length === 0 && holidays.length === 0)
    return null;
  const liveCards = cards.filter((card) => card.state === 'LIVE');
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
            {liveCards.length > 0 && (
              <Badge size="sm" className="ml-0.5">
                LIVE
              </Badge>
            )}
          </Link>
        </Button>
      )}
      {liveCards.length > 0 && (
        <section aria-label="지금 진행 중" className="flex flex-col gap-2.5">
          {liveCards.map((card) => (
            <LiveCard
              key={`${card.block.activityId}:${card.block.scheduleId ?? ''}:${card.block.from?.date ?? ''}`}
              card={card}
              nowMin={nowMin}
            />
          ))}
        </section>
      )}
      {(holidays.length > 0 || cancelled.length > 0) && (
        <section aria-label="오늘의 변경" className="flex flex-col gap-2">
          <HolidayNotes items={holidays} className="flex flex-col gap-2" />
          {cancelled.map((block) => (
            <CancelledCard
              key={`${block.activityId}:${block.scheduleId ?? ''}`}
              block={block}
            />
          ))}
        </section>
      )}
    </>
  );
}
