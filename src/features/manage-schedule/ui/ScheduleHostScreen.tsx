'use client';

import {
  Badge,
  Button,
  formatRepeat,
  ItemGroup,
  ListRow,
  Skeleton,
  Switch,
  Text,
} from '@dearby/design-system';
import {
  calendarDateOf,
  repeatRuleOf,
  type ActivityRecord,
} from '@/entities/activity';
import { dateText, spanText } from '@/entities/timetable';
import { ConfirmDialog, LoadError, LoadingRegion } from '@/shared/ui';
import { holidayDates, occurrenceRows, timeText } from '../lib/schedule-host';
import { useScheduleHost, type ScheduleHost } from '../model/schedule-host';
import { HolidaySheet, ImportSheet, OccurrenceSheet } from './ScheduleSheets';

/** 일정 바꾸기 화면의 자리 */
export function ScheduleHostSkeleton() {
  return (
    <div className="flex flex-col gap-4 pt-2">
      <Skeleton className="h-6 w-1/3" />
      <Skeleton className="h-[120px] w-full rounded-xl" />
      <Skeleton className="h-6 w-1/3" />
      <Skeleton className="h-[200px] w-full rounded-xl" />
    </div>
  );
}

/**
 * 호스트의 일정 바꾸기(/open/activities/{id}/schedule, 계약 02 "반복 일정" · "쉬는 날과 보강", 서버 #262):
 * 쉬는 날(직접 더하기 · 공휴일 불러오기 · 지우기, 겹치는 따로 추가한 일정 알림) → 반복 일정마다 앞으로의 회차(누르면 이 일정만 고치기 · 취소 ·
 * 이 날부터 나누기) → 보강(반복이 아닌 일정마다 스위치). 모두 활동 본문과 따로 바로 저장한다
 */
export function ScheduleHostScreen({ activity }: { activity: ActivityRecord }) {
  const host = useScheduleHost(activity);
  return (
    <LoadingRegion loading={host.loading}>
      {host.failed ? (
        <LoadError message="쉬는 날을 불러오지 못했어요" onRetry={host.retry} />
      ) : host.loading ? (
        <ScheduleHostSkeleton />
      ) : (
        <div className="flex flex-col gap-6 pt-2">
          <Holidays host={host} />
          {host.repeating.map(({ schedule, label }) => {
            const rows = occurrenceRows(schedule, host.today);
            const start = schedule.from
              ? calendarDateOf(schedule.from.date)
              : undefined;
            return (
              <section
                key={schedule.id}
                aria-label={label}
                className="flex flex-col gap-2"
              >
                <Text as="h2" variant="section">
                  {label}
                </Text>
                <Text as="p" variant="caption" tone="muted">
                  {schedule.repeat && start
                    ? `${formatRepeat(repeatRuleOf(schedule.repeat), start)} · `
                    : ''}
                  회차를 누르면 이 일정만 고치거나 취소해요
                </Text>
                {rows.length === 0 ? (
                  <Text as="p" variant="body" tone="muted" className="py-4">
                    앞으로 석 달 안에 회차가 없어요
                  </Text>
                ) : (
                  <ItemGroup>
                    {rows.map((row) => (
                      <ListRow
                        key={row.date}
                        title={
                          <span className={row.cancelled ? 'line-through' : ''}>
                            {dateText(row.date)}
                          </span>
                        }
                        subtitle={[
                          timeText(row),
                          row.changed && row.title !== schedule.title
                            ? row.title
                            : '',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                        trailing={
                          row.cancelled ? (
                            <Badge variant="destructive" size="sm">
                              취소
                            </Badge>
                          ) : row.changed ? (
                            <Badge variant="mint" size="sm">
                              바뀜
                            </Badge>
                          ) : undefined
                        }
                        onClick={() => host.setOccurrence({ schedule, row })}
                      />
                    ))}
                  </ItemGroup>
                )}
              </section>
            );
          })}
          {host.single.length > 0 && (
            <section
              aria-labelledby="schedule-makeup"
              className="flex flex-col gap-2"
            >
              <Text id="schedule-makeup" as="h2" variant="section">
                보강
              </Text>
              <Text as="p" variant="caption" tone="muted">
                빠진 회차를 메우려고 따로 연 일정에 표시해요. 참가자에게
                “보강”으로 보여요
              </Text>
              <ItemGroup>
                {host.single.map(({ schedule, label }) => (
                  <ListRow
                    key={schedule.id}
                    title={label}
                    subtitle={spanText(schedule.from, schedule.to)}
                    trailing={
                      <Switch
                        aria-label={`${label} 보강`}
                        checked={schedule.makeup === true}
                        disabled={host.togglingMakeup === schedule.id}
                        onCheckedChange={(on) => host.setMakeup(schedule, on)}
                      />
                    }
                  />
                ))}
              </ItemGroup>
            </section>
          )}
          {host.repeating.length === 0 && host.single.length === 0 && (
            <Text as="p" variant="body" tone="muted" className="py-6">
              날짜가 있는 활동 일정이 없어요
            </Text>
          )}
        </div>
      )}
      <HolidaySheet host={host} />
      <ImportSheet host={host} />
      <OccurrenceSheet host={host} />
      <ConfirmDialog
        open={host.confirming !== null}
        onOpenChange={(open) => !open && host.setConfirming(null)}
        title={
          host.confirming?.kind === 'split'
            ? '이 날부터 나눌까요'
            : '이 일정만 취소할까요'
        }
        message={
          host.confirming
            ? host.confirming.kind === 'split'
              ? `${dateText(host.confirming.row.date)}부터 새 반복 일정으로 나눠요. 앞의 회차는 그대로이고, 새 일정의 시각 · 요일은 활동을 고칠 때 바꿔요`
              : `${dateText(host.confirming.row.date)} ${host.confirming.schedule.title} 일정을 취소하고 확정된 참가자에게 알려요. 나중에 되돌릴 수 있어요`
            : ''
        }
        action={host.confirming?.kind === 'split' ? '나누기' : '취소하기'}
        variant={
          host.confirming?.kind === 'split' ? 'default' : 'destructive-fill'
        }
        pending={host.changing}
        onConfirm={host.confirm}
      />
    </LoadingRegion>
  );
}

/** 쉬는 날 묶음: 줄(날짜 · 이름, 지우기), 쉬는 날 추가 · 공휴일 불러오기, 겹치는 따로 추가한 일정 */
function Holidays({ host }: { host: ScheduleHost }) {
  return (
    <section
      aria-labelledby="schedule-holidays"
      className="flex flex-col gap-2"
    >
      <Text id="schedule-holidays" as="h2" variant="section">
        쉬는 날
      </Text>
      <Text as="p" variant="caption" tone="muted">
        쉬는 날에는 모든 반복 일정이 열리지 않아요. 따로 추가한 일정은 그대로
        열려요
      </Text>
      <ItemGroup>
        {host.holidays.map((holiday) => (
          <ListRow
            key={holiday.id}
            icon="calendarDot"
            title={holidayDates(holiday)}
            subtitle={holiday.name ?? undefined}
            trailing={
              <Button
                type="button"
                variant="plain"
                size="icon-sm"
                icon="close"
                aria-label={`${holidayDates(holiday)} 쉬는 날 지우기`}
                disabled={host.savingHolidays}
                onClick={() => host.removeHoliday(holiday.id)}
              />
            }
          />
        ))}
        <ListRow
          add
          icon="addCircle"
          title="쉬는 날 추가"
          onClick={() => host.setAddingHoliday(true)}
        />
        <ListRow
          add
          icon="calendarAlt"
          title="공휴일 불러오기"
          onClick={() => host.setImporting(true)}
        />
      </ItemGroup>
      {host.overlaps.length > 0 && (
        <ul className="flex flex-col gap-1">
          {host.overlaps.map((overlap) => (
            <li key={`${overlap.scheduleId}:${overlap.holidayId}`}>
              <Text as="p" variant="caption" tone="muted">
                {overlap.title}({dateText(overlap.date)})은 쉬는 날과 겹쳐요.
                따로 추가한 일정이라 그대로 열려요
              </Text>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
