'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  Badge,
  Button,
  Card,
  CardTitle,
  Icon,
  ListGroup,
  ListRow,
  ScheduleCard,
  ScheduleCardSkeleton,
  Text,
  Timeline,
} from '@dearby/design-system';
import {
  activityRows,
  chosenTrackText,
  dayKeyAt,
  effectivePlace,
  failedStage,
  hasRepeat,
  isApplicant,
  isConfirmed,
  nextDdayLabel,
  nextText,
  nowMinute,
  placesDiffer,
  recruitDdayLabel,
  recruitText,
  resolvedPlace,
  scheduleChanges,
  ScheduleChangeList,
  ScheduleDetailSheet,
  whenText,
  stageRows,
  statusText,
  type ActivityRecord,
  type ActivityTimeline,
  type ScheduleDetail,
  type TimelineRow,
  useActivityHolidays,
  isOnline,
} from '@/entities/activity';
import { startNavigation, useNow } from '@/shared/lib';
import { LoadError } from '@/shared/ui';
import type { useTimeline } from '../model/use-timeline';
import { ProgressBar } from './ProgressBar';
import {
  ScheduleCalendar,
  ScheduleViewSwitch,
  type ScheduleView,
} from './ScheduleViews';
import { TrackSheet } from './TrackSheet';

/**
 * 활동 상세의 선발 과정 카드와 일정 카드(계약 "선발 단계" · "트랙마다 다른 선발 과정", 흐름은 docs/flows/activity.md).
 * 지금의 "일정" 묶음(선발 과정 / 활동 일정 목록) 자리에 놓인다. 같은 내용을 두 곳에 두지 않는다: 선발 과정이 앞, 일정에는 활동의 일정만.
 * 재료는 서버의 타임라인(GET /v1/activities/{id}/timeline)이다. 받는 동안은 카드 스켈레톤, 타임라인이 없는 서버(404)에서는 fallback(지금의 일정 묶음)을 그린다.
 * 일정이 트랙에 따라 갈리는 활동은 트랙을 골라야 날짜가 보인다. 고른 트랙은 카드 위 줄에 적고 누르면 바꾼다
 */
export function TimelineCards({
  activity,
  flow,
  fallback,
}: {
  activity: ActivityRecord;
  /** 타임라인과 트랙 고르기(useTimeline). 활동 상세의 장소 칸도 같은 타임라인을 쓰도록 화면이 받아 넘긴다 */
  flow: ReturnType<typeof useTimeline>;
  /** 타임라인이 없는 서버에서 그릴 것(지금의 일정 묶음) */
  fallback: ReactNode;
}) {
  const { timeline, loading, failed, retry, pick } = flow;
  const [choosing, setChoosing] = useState(false);
  // 일정 줄을 누르면 여는 일정 상세 시트
  const [opened, setOpened] = useState<ScheduleDetail | null>(null);
  // 프로그램의 일정은 달력이 기본(계약 02 "활동의 시간표")
  const [view, setView] = useState<ScheduleView>('calendar');
  const nowMin = nowMinute(useNow(60_000));
  // 쉬는 날은 반복 일정에만 걸린다(반복이 없으면 받지 않는다)
  const holidays = useActivityHolidays(activity.id, {
    enabled: hasRepeat(timeline?.schedules ?? []),
  });

  if (loading)
    return (
      <div className="mt-7">
        <ScheduleCardSkeleton />
      </div>
    );
  if (failed)
    return (
      <div className="mt-7">
        <LoadError message="일정을 불러오지 못했어요" onRetry={retry} />
      </div>
    );
  if (!timeline) return fallback;

  const { trackChoice, datesHidden, selection } = timeline;
  const chosen = chosenTrackText(timeline);
  // 일정마다 장소가 다른 활동에서만 일정 줄에 장소를 보인다(모두 같은 장소면 줄을 더 길게 만들지 않는다)
  // 일정이 장소를 적지 않았을 때 물려받는 활동 장소: 장소를 덮어쓰는 트랙을 고르기 전에는 활동의 기본 장소, 고른 뒤에는 그 트랙의 장소
  const activityPlace = resolvedPlace(activity, trackChoice.trackIds);
  const perPlace = placesDiffer(timeline.schedules, activityPlace);
  const schedule = activityRows(
    timeline.period,
    timeline.schedules,
    nowMin,
    perPlace ? { place: activityPlace } : undefined,
  );
  const detailOf = (id: string): ScheduleDetail | undefined => {
    const item = timeline.schedules.find((candidate) => candidate.id === id);
    if (!item) return undefined;
    return {
      title: item.title,
      when: whenText(item, nowMin),
      place: effectivePlace(item.place, isOnline(item), activityPlace),
      online: isOnline(item),
      onlineUrl: item.onlineUrl,
      note: item.makeup ? '보강' : undefined,
    };
  };
  const applicant = isApplicant(selection);
  // 선발 중인 지원자: 진행 상태가 있고 탈락하지도 확정되지도 않았다
  const selecting =
    applicant && !isConfirmed(selection) && !failedStage(selection);
  // 볼 수 있는 링크만(볼 수 없는 일정은 줄에 "온라인"만 보인다)
  const links = timeline.schedules.filter((item) => item.onlineUrl);
  // 달력 · 주간 보기는 날짜 있는 일정이 있는 프로그램에만(이벤트는 시간표로 본다)
  const viewable =
    activity.program.mode !== 'EVENT' &&
    timeline.schedules.some((item) => item.from !== null);
  const shown = viewable ? view : 'list';
  // 바뀐 일정: "이 일정만" 고치거나 취소한 회차와 쉬는 날(지나간 것은 빼고)
  const changes = scheduleChanges(
    timeline.schedules,
    holidays.data?.holidays ?? [],
    dayKeyAt(nowMin),
    nowMin,
  );
  const choose = (
    <Button
      type="button"
      variant="mint"
      size="sm"
      onClick={() => setChoosing(true)}
    >
      트랙 고르기
    </Button>
  );
  return (
    <div className="mt-7 flex flex-col gap-4">
      {trackChoice.required && chosen !== '' && (
        <ListGroup className="mt-0">
          <ListRow
            icon="layers"
            title={chosen}
            trailing={
              <>
                {trackChoice.mine && trackChoice.myTrackIds && (
                  <Badge variant="mint" size="sm">
                    내 트랙
                  </Badge>
                )}
                바꾸기
                <Icon name="chevronRight" className="size-4" />
              </>
            }
            onClick={() => setChoosing(true)}
          />
        </ListGroup>
      )}
      {!isConfirmed(selection) && (
        <SelectionCard
          // 트랙을 바꾸면 펼친 것을 접고 처음 모습부터 다시 보여 준다
          key={trackChoice.trackIds.join(',')}
          activity={activity}
          timeline={timeline}
          nowMin={nowMin}
          choose={choose}
        />
      )}
      {schedule.length > 0 ? (
        <ScheduleCard groups={[]}>
          {viewable ? (
            // 보기 전환은 제목 줄 오른쪽의 아이콘 단추(44px 자리가 제목 줄을 키우지 않게 위아래를 당긴다)
            <div className="-my-2 mb-0 flex items-center">
              <ScheduleCard.Title className="flex-1" />
              <ScheduleViewSwitch value={view} onChange={setView} />
            </div>
          ) : (
            <ScheduleCard.Title />
          )}
          {shown === 'list' ? (
            <>
              <Timeline groups={[]}>
                <Timeline.Group group={{ title: '활동', items: [] }}>
                  {schedule.map((row) => {
                    const detail = detailOf(row.id);
                    return detail ? (
                      <ScheduleLine
                        key={row.id}
                        row={row}
                        onOpen={() => setOpened(detail)}
                      />
                    ) : (
                      <Timeline.Item key={row.id} item={row} />
                    );
                  })}
                </Timeline.Group>
              </Timeline>
              <ScheduleChangeList changes={changes} className="mt-1" />
            </>
          ) : (
            <ScheduleCalendar
              activityId={activity.id}
              view={shown}
              schedules={timeline.schedules}
              holidays={holidays.data?.holidays ?? []}
              today={dayKeyAt(nowMin)}
              activityPlace={activityPlace}
              perPlace={perPlace}
              onOpen={setOpened}
            />
          )}
          {selecting && (
            <ScheduleCard.Note className="mt-1">
              {/* 캘린더 구독으로(그 주소를 캘린더 앱에 넣어 두면 합격한 뒤 일정이 들어온다) */}
              <Link
                href="/settings/calendar"
                onNavigate={() => startNavigation('/settings/calendar')}
                className="underline-offset-2 hover:underline"
              >
                합격하면 일정이 내 캘린더에 자동으로 들어가요
                <Icon
                  name="chevronRight"
                  className="ml-0.5 inline size-3.5 align-[-2px]"
                />
              </Link>
            </ScheduleCard.Note>
          )}
          {/* 온라인 링크(#118): 타임라인 줄은 글만 받아 카드 아래에 눌러 여는 줄로 둔다 */}
          {links.length > 0 && (
            <ul className="mt-2 flex flex-col gap-1.5">
              {links.map((item) => (
                <li key={item.id}>
                  <Text as="p" variant="caption">
                    <a
                      href={item.onlineUrl ?? undefined}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-accent-foreground"
                    >
                      <Icon name="link" className="size-4" />
                      {item.title} 온라인 링크
                      <span className="sr-only">, 새 창</span>
                    </a>
                  </Text>
                </li>
              ))}
            </ul>
          )}
        </ScheduleCard>
      ) : (
        // 선발 단계가 없는 활동에서 트랙을 고르기 전: 일정 카드가 고르기를 맡는다
        datesHidden &&
        selection.stages.length === 0 && (
          <ScheduleCard groups={[]}>
            <ScheduleCard.Title />
            <ChoosePrompt>{choose}</ChoosePrompt>
          </ScheduleCard>
        )
      )}
      <ScheduleDetailSheet detail={opened} onClose={() => setOpened(null)} />
      {trackChoice.required && (
        <TrackSheet
          open={choosing}
          onOpenChange={setChoosing}
          choice={trackChoice}
          onSubmit={pick}
        />
      )}
    </div>
  );
}

/**
 * 눌러 일정 상세를 여는 타임라인 줄. 디자인 시스템 Timeline.Item과 같은 모양(점 + 제목 · 날짜 · 배지)이고 글 덩이가 하나의 단추다
 * (Timeline.Item은 글만 받는다)
 */
function ScheduleLine({
  row,
  onOpen,
}: {
  row: TimelineRow;
  onOpen: () => void;
}) {
  return (
    <li className="relative grid grid-cols-[14px_minmax(0,1fr)] items-start gap-3 pb-[18px] after:absolute after:bottom-0 after:left-1.5 after:top-[17px] after:border-l after:border-border last:[&:is(:last-child)]:after:hidden">
      <span className="ml-[3px] mt-[7px] size-[7px] rounded-full bg-primary" />
      <button
        type="button"
        aria-label={[row.title, row.when, row.dday].filter(Boolean).join(', ')}
        onClick={onOpen}
        className="-my-1 min-w-0 rounded-lg py-1 text-left outline-none pressable focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Text as="b" variant="innerTitle" block>
          {row.title}
        </Text>
        <Text variant="caption" tone="muted">
          {row.when}
        </Text>
        {row.dday && (
          <Badge size="sm" className="ml-1.5 align-[1px]">
            {row.dday}
          </Badge>
        )}
      </button>
    </li>
  );
}

/** 트랙을 고르기 전의 안내와 고르기 단추 */
function ChoosePrompt({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-2.5 pt-1">
      <Text as="p" variant="caption" tone="muted">
        트랙을 고르면 일정을 볼 수 있어요
      </Text>
      {children}
    </div>
  );
}

/** 타임라인의 줄들(디자인 시스템 Timeline의 점과 선). 탈락 뒤의 단계는 흐리게 둔다 */
function Rows({ rows }: { rows: TimelineRow[] }) {
  return (
    <Timeline groups={[]}>
      {rows.map((row) => (
        <Timeline.Item
          key={row.id}
          item={row}
          className={row.dim ? 'opacity-45' : undefined}
        />
      ))}
    </Timeline>
  );
}

/**
 * 선발 과정 카드.
 * - 방문자(지원 전)와 다른 트랙을 둘러보는 지원자: 날짜 목록(모집 → 단계마다 진행 일시 · 발표 예정일)
 * - 지원자: 접힌 모습(가로 진행 막대 + 지금 상태 한 줄 + 다음 날짜와 남은 날)이 먼저이고, 오른쪽 "날짜 보기"를 누르면 그 자리에서
 *   날짜 목록으로 펼친다. 펼치면 막대는 접는다(둘을 함께 보이지 않는다). 다시 누르면("접기") 접힌다. 단계가 하나뿐이면 막대 없이 "승인 대기"
 * - 트랙을 고르기 전(datesHidden): 단계 이름만 적고 "트랙을 고르면 일정을 볼 수 있어요"와 고르기 단추
 * 모집 줄도 단계도 없으면 그리지 않는다
 */
function SelectionCard({
  activity,
  timeline,
  nowMin,
  choose,
}: {
  activity: ActivityRecord;
  timeline: ActivityTimeline;
  nowMin: number;
  choose: ReactNode;
}) {
  const { selection, datesHidden } = timeline;
  const [open, setOpen] = useState(false);
  const applicant = isApplicant(selection);
  const recruit = recruitText(activity.recruitment, nowMin);
  const { from, to } = activity.recruitment;
  const rows: TimelineRow[] = [
    ...(recruit
      ? [
          {
            id: 'recruitment',
            title: from && to ? '모집' : to ? '모집 마감' : '모집 시작',
            when: applicant ? `${recruit} · 지원했어요` : recruit,
            dday: applicant ? undefined : recruitDdayLabel(activity, nowMin),
          },
        ]
      : []),
    ...stageRows(selection, nowMin),
  ];
  if (rows.length === 0) return null;

  if (datesHidden)
    return (
      <Card>
        <CardTitle>선발 과정</CardTitle>
        {selection.stages.length > 0 && (
          <Text as="p" variant="body" className="mb-2">
            {selection.stages.map((stage) => stage.name).join(' → ')}
          </Text>
        )}
        <ChoosePrompt>{choose}</ChoosePrompt>
      </Card>
    );

  if (!applicant)
    return (
      <Card>
        <CardTitle>선발 과정</CardTitle>
        <Rows rows={rows} />
      </Card>
    );

  const next = nextText(selection, nowMin);
  const dday = nextDdayLabel(selection, nowMin);
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <CardTitle>선발 과정</CardTitle>
        <Button
          type="button"
          variant="plain"
          size="sm"
          className="-mr-2 -mt-1.5"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? '접기' : '날짜 보기'}
        </Button>
      </div>
      {open ? (
        <Rows rows={rows} />
      ) : (
        <div className="flex flex-col gap-3">
          {selection.stages.length > 1 && <ProgressBar selection={selection} />}
          <div>
            <Text as="p" variant="innerTitle">
              {statusText(selection)}
            </Text>
            {next && (
              <Text as="p" variant="caption" tone="muted" className="mt-0.5">
                {next}
                {dday && (
                  <Badge size="sm" className="ml-1.5 align-[1px]">
                    {dday}
                  </Badge>
                )}
              </Text>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
