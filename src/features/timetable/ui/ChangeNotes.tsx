'use client';

import Link from 'next/link';
import { Badge, Card, Text } from '@dearby/design-system';
import { dateText } from '@/entities/timetable';
import { startNavigation } from '@/shared/lib';
import type { MineBlock } from '@/entities/timetable';
import type { ActivityHoliday } from '../model/schedule-marks';

const activityHref = (activityId: string) =>
  `/activities/${encodeURIComponent(activityId)}`;

/** 칸의 표시 배지(서버가 칸에 싣는다, #267): "이 일정만" 고친 회차는 "바뀐 일정", 보강 일정은 "보강" */
export function MarkBadges({ block }: { block: MineBlock }) {
  const { changed, makeup } = block;
  return (
    <>
      {changed && (
        <Badge variant="mint" size="sm">
          바뀐 일정
        </Badge>
      )}
      {makeup && <Badge size="sm">보강</Badge>}
    </>
  );
}

/**
 * 취소한 회차의 카드: 활동 이름 · 일정 제목(가운데 줄)과 "취소" 배지, 아래 "이 날 일정이 취소됐어요". 누르면 활동 상세(바뀐 일정이 보인다)
 */
export function CancelledCard({ block }: { block: MineBlock }) {
  const href = activityHref(block.activityId);
  return (
    <Card className="relative">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <Text as="p" variant="innerTitle" tone="muted">
            <Link
              href={href}
              onNavigate={() => startNavigation(href)}
              className="line-through decoration-1 outline-none after:absolute after:inset-0 after:rounded-[inherit] focus-visible:after:ring-2 focus-visible:after:ring-ring"
            >
              {block.activityName}
              {block.title ? ` · ${block.title}` : ''}
            </Link>
          </Text>
          <Text as="p" variant="caption" tone="muted">
            이 날 일정이 취소됐어요
          </Text>
        </div>
        <Badge variant="destructive" size="sm">
          취소
        </Badge>
      </div>
    </Card>
  );
}

/** 쉬는 날 줄들: "쉬는 날" 배지, 활동 이름, 날짜(여러 날이면 기간) · 이름 */
export function HolidayNotes({
  items,
  className,
}: {
  items: ActivityHoliday[];
  className?: string;
}) {
  if (items.length === 0) return null;
  return (
    <ul className={className}>
      {items.map(({ key, activityName, holiday }) => (
        <li key={key} className="flex items-start gap-2">
          <Badge
            variant="muted"
            size="sm"
            className="mt-px min-w-[52px] shrink-0 justify-center"
          >
            쉬는 날
          </Badge>
          <Text as="p" variant="caption" className="min-w-0 flex-1">
            <span className="font-semibold">{activityName}</span>
            <span className="text-muted-foreground">
              {' '}
              {holiday.from === holiday.to
                ? dateText(holiday.from)
                : `${dateText(holiday.from)} ~ ${dateText(holiday.to)}`}
              {holiday.name ? ` · ${holiday.name}` : ''}
            </span>
          </Text>
        </li>
      ))}
    </ul>
  );
}
