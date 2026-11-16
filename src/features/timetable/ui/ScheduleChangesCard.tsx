'use client';

import { Card } from '@dearby/design-system';
import {
  dayKeyAt,
  hasRepeat,
  nowMinute,
  scheduleChanges,
  ScheduleChangeList,
  useActivityHolidays,
  useActivityTimeline,
} from '@/entities/activity';
import { useSession } from '@/entities/session';
import { useNow } from '@/shared/lib';

/**
 * 활동 시간표 화면 위의 "바뀐 일정" 카드(계약 02 "반복 일정" · "쉬는 날과 보강"): 앞으로의 취소한 회차 · 고친 회차 · 쉬는 날.
 * 일정은 타임라인(로그인했으면 내 구분으로 해석한 것)에서 읽는다. 없으면 그리지 않는다
 */
export function ScheduleChangesCard({ activityId }: { activityId: string }) {
  const status = useSession((state) => state.status);
  const { data: timeline } = useActivityTimeline(activityId, undefined, {
    enabled: status !== 'loading',
  });
  const schedules = timeline?.schedules ?? [];
  const holidays = useActivityHolidays(activityId, {
    enabled: hasRepeat(schedules),
  });
  const nowMin = nowMinute(useNow(60_000));
  const changes = scheduleChanges(
    schedules,
    holidays.data?.holidays ?? [],
    dayKeyAt(nowMin),
    nowMin,
  );
  if (changes.length === 0) return null;
  return (
    <Card className="mt-2">
      <ScheduleChangeList changes={changes} />
    </Card>
  );
}
