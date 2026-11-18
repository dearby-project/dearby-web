'use client';

import Link from 'next/link';
import { Card, CardTitle, Icon, Text, Timeline } from '@dearby/design-system';
import type { ActivityRecord } from '@/entities/activity';
import {
  entryRange,
  pagesOf,
  rangeText,
  useMyActivityTimetable,
  useTimetable,
} from '@/entities/timetable';
import { startNavigation } from '@/shared/lib';
import { columnsOf } from '../lib/columns';

/** 요약에 보이는 줄 수 */
const ROWS = 3;

/** 활동의 시간표 주소 */
export const timetableHref = (activityId: string) =>
  `/activities/${activityId}/timetable`;

/**
 * 활동 상세의 시간표 요약 카드(시안 Event "시간표"): 제목 오른쪽에 트랙 수, 확정된 참가자는 내 일정의 앞 세 줄(고를 것이 남은 시간대는
 * 제목 없이 "고를 항목 n개" · "아직 고르지 않음"), 그 밖은 첫 장의 앞 세 항목. 아래 "시간표 전체 보기 ›". 시간표가 없으면 그리지 않는다
 */
export function TimetableSummary({ activity }: { activity: ActivityRecord }) {
  const { data } = useTimetable(activity.id);
  const participant = data?.participant ?? false;
  const mine = useMyActivityTimetable(activity.id, { enabled: participant });
  const pages = pagesOf(data?.sections ?? []);
  if (pages.length === 0) return null;
  const tracks = columnsOf(
    activity,
    pages.flatMap((page) => page.items),
  ).length;
  const rows =
    participant && mine.data
      ? mine.data.blocks
          .flatMap((block) => block.entries)
          .filter((entry) => entry.item?.kind !== 'BREAK')
          .slice(0, ROWS)
          .map((entry, index) =>
            entry.type === 'CHOICE'
              ? {
                  id: `choice-${index}`,
                  title: `고를 항목 ${entry.count}개`,
                  when: `${entryRange(entry)} · 아직 고르지 않음`,
                }
              : {
                  id: entry.item?.id ?? `item-${index}`,
                  title: entry.item?.title ?? '',
                  when: `${entryRange(entry)}${entry.item?.picked ? ' · 담은 항목' : entry.item?.trackIds.length === 0 ? ' · 공통' : ''}`,
                },
          )
      : pages[0].items
          .filter((item) => item.kind !== 'BREAK')
          .slice(0, ROWS)
          .map((item) => ({
            id: item.id,
            title: item.title,
            when: rangeText(item.start, item.end),
          }));
  const href = timetableHref(activity.id);
  return (
    <Card className="mt-4">
      <div className="flex items-start justify-between gap-3">
        <CardTitle>{participant ? '내 시간표' : '시간표'}</CardTitle>
        {tracks > 0 && (
          <Text as="span" variant="caption" tone="muted">
            트랙 {tracks}개
          </Text>
        )}
      </div>
      <Timeline groups={[]}>
        {rows.map((row) => (
          <Timeline.Item key={row.id} item={row} />
        ))}
      </Timeline>
      <Link
        href={href}
        onNavigate={() => startNavigation(href)}
        className="mt-3 inline-flex items-center gap-0.5 text-caption font-semibold text-accent-foreground"
      >
        시간표 전체 보기
        <Icon name="chevronRight" className="size-4" />
      </Link>
    </Card>
  );
}
