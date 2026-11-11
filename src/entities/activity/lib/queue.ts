import type { Activity, ProgramDetailData } from '@dearby/design-system';
import { QUEUE_ACTIVITIES } from '../api/sample';
import type { QueueProgram } from '../model/queue';
import { dateOf, timeOf } from './date';

/**
 * 맞춤 대기열의 프로그램 화면(디자인 시스템 ProgramDetail). 모집 중인 예시 활동만 행으로 싣는다.
 * 대기열은 아직 예시 데이터라(#104) 시각도 예시의 지금(now)을 기준으로 한다
 */
export function programDetailOf(
  program: QueueProgram,
  now: string,
): ProgramDetailData {
  const open: Activity[] = QUEUE_ACTIVITIES.filter(
    (a) =>
      program.activityIds.includes(a.id) &&
      new Date(now) < new Date(a.deadline),
  ).map((a) => ({
    id: a.id,
    kind: a.kind,
    thumb: a.thumb,
    host: a.host,
    title: a.title,
    metas: [
      // 날짜 소제목이 없는 목록이라 일정 줄에 날짜까지 쓴다
      {
        label: '모집',
        value: `${dateOf(a.deadline, now)} ${timeOf(a.deadline)} 마감`,
      },
      ...(a.placeShort
        ? [{ icon: 'place' as const, label: '장소', value: a.placeShort }]
        : []),
    ],
  }));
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
    open,
    past: [],
  };
}
