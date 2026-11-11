import type {
  Activity,
  ActivityDetailData,
  ProgramDetailData,
} from '@dearby/design-system';
import type { HomeActivity, MyActivity, QueueProgram } from '../model/types';
import { dateOf, ddayOf, timeOf } from './date';
import { isOpen, isUpcoming } from './feed';

// 예시 데이터(model/types)를 디자인 시스템 부품이 받는 모양으로 옮긴다

const hostOf = ({ host }: HomeActivity) => ({
  logo: host.logo,
  initial: host.initial,
  text: `${host.organization} · ${host.program}`,
});

const placeMeta = (value?: string) =>
  value ? [{ icon: 'place' as const, label: '장소', value }] : [];

/** 홈 내 활동 행: 다음 일정 + D-day, 고른 구분으로 해석한 장소, 진행 트랙 */
export function myRow(
  activity: HomeActivity,
  mine: MyActivity,
  now: string,
): Activity {
  return {
    id: activity.id,
    kind: activity.kind,
    status: mine.status,
    thumb: activity.thumb,
    host: hostOf(activity),
    title: activity.title,
    metas: [
      { label: mine.next.label, dday: ddayOf(mine.next.at, now) },
      ...placeMeta(mine.placeShort),
    ],
    steps: mine.steps,
    more: mine.more,
    timetable: mine.timetable,
  };
}

/**
 * 모집 목록 행(지원할 수 있는 활동 · 모집 예정인 활동). 날짜 소제목 아래라 일정 줄은 시각만 쓴다.
 * 내 활동에 있는 활동은 같은 상태 글리프를 단다. 구분 줄은 FeedRow가 따로 그린다
 */
export function feedRow(
  activity: HomeActivity,
  mine: MyActivity | undefined,
  now: string,
): Activity {
  const { from, to } = activity.recruit ?? {};
  return {
    id: activity.id,
    kind: activity.kind,
    status: mine?.status,
    thumb: activity.thumb,
    host: hostOf(activity),
    title: activity.title,
    metas: [
      ...(isUpcoming(activity, now) && from
        ? [{ label: '모집', value: `${timeOf(from)} 시작` }]
        : to
          ? [{ label: '모집', value: `${timeOf(to)} 마감` }]
          : []),
      ...placeMeta(activity.placeShort),
    ],
  };
}

/** 활동 상세(디자인 시스템 ActivityDetail). 일정이 없는 활동은 모집 마감(시작) 한 줄만 그린다 */
export function detailOf(
  activity: HomeActivity,
  mine: MyActivity | undefined,
  now: string,
): ActivityDetailData {
  const { from, to } = activity.recruit ?? {};
  const upcoming = isUpcoming(activity, now);
  const open = isOpen(activity, now);
  const stamp = (iso: string, time = true) =>
    time ? `${dateOf(iso, now)} ${timeOf(iso)}` : dateOf(iso, now);
  const recruit =
    upcoming && from
      ? { title: '모집 시작', at: from, text: `${stamp(from)} 시작` }
      : to
        ? { title: '모집 마감', at: to, text: `${stamp(to)} 마감` }
        : null;
  const next = mine && !recruit ? mine.next : null;
  const future = (iso: string) => new Date(iso) > new Date(now);
  return {
    kind: activity.kind,
    host: { logo: activity.host.logo, text: hostOf(activity).text },
    title: activity.title,
    cover: activity.cover,
    dday: recruit
      ? ddayOf(recruit.at, now)
      : next
        ? ddayOf(next.at, now)
        : undefined,
    state: open ? '모집 중' : upcoming ? '모집 예정' : undefined,
    picker: activity.picker,
    metas: [
      ...(recruit ? [{ label: '모집', value: recruit.text }] : []),
      ...(next ? [{ label: next.label, value: stamp(next.at) }] : []),
      ...(activity.period
        ? [{ icon: 'clock' as const, label: '활동', value: activity.period }]
        : []),
      ...placeMeta(
        activity.placeDetail ?? mine?.placeShort ?? activity.placeShort,
      ),
    ],
    schedule: activity.schedule
      ? activity.schedule.map((group) => ({
          title: group.title,
          items: group.items.map((item, i) => ({
            title: item.title,
            when: item.time ? `${stamp(item.at)} 마감` : stamp(item.at, false),
            // D-day는 다가오는 첫 일정에만
            dday:
              i === 0 && item.time && future(item.at)
                ? ddayOf(item.at, now)
                : undefined,
          })),
        }))
      : recruit
        ? [
            {
              title: '선발 과정',
              items: [
                {
                  title: recruit.title,
                  when: recruit.text,
                  dday: ddayOf(recruit.at, now),
                },
              ],
            },
          ]
        : next
          ? [
              {
                title: '활동 일정',
                items: [
                  {
                    title: next.label,
                    when: stamp(next.at),
                    dday: ddayOf(next.at, now),
                  },
                ],
              },
            ]
          : [],
    note: activity.note,
  };
}

/** 맞춤 대기열의 프로그램 화면(디자인 시스템 ProgramDetail). 모집 중인 활동만 행으로 싣는다 */
export function programDetailOf(
  program: QueueProgram,
  activities: HomeActivity[],
  mine: MyActivity[],
  now: string,
): ProgramDetailData {
  const open = activities.filter(
    (a) => program.activityIds.includes(a.id) && isOpen(a, now),
  );
  return {
    id: program.id,
    kind: program.kind,
    thumb: program.cover
      ? { cover: program.cover }
      : { color: program.color ?? '#007F80', logo: program.logo },
    host: {
      logo: program.logo,
      initial: program.organization.slice(0, 1),
      text: program.organization,
    },
    count: program.activityIds.length,
    title: program.title,
    desc: program.desc,
    cover: program.cover,
    chips: program.fields,
    counts: program.counts,
    open: open.map((a) => {
      const row = feedRow(
        a,
        mine.find((m) => m.activityId === a.id),
        now,
      );
      // 날짜 소제목이 없는 목록이라 일정 줄에 날짜까지 쓴다
      const to = a.recruit!.to!;
      row.metas[0] = {
        label: '모집',
        value: `${dateOf(to, now)} ${timeOf(to)} 마감`,
      };
      return row;
    }),
    past: [],
  };
}
