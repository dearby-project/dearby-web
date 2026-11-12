import {
  joinsInApp,
  type ActivityBody,
  type ActivityRecord,
  type JoinMode,
  type Moment,
} from '@/entities/activity';
import { withScheme } from '@/shared/lib';
import {
  scheduleValuesOf,
  schedulesBody,
  type ScheduleValue,
} from './schedule';

// 활동 폼 값 ↔ 서버 본문(docs/api/activity.md "POST /v1/activities", "참여 방식"). 길이 · 범위는 서버가 보고 400의 안내 문장을 그대로 보인다

/** 날짜 칸(고른 서울 달력 날짜 yyyy-MM-dd, 비면 '')과 시각 칸('HH:mm', 비면 '') */
export type MomentValue = { date: string; time: string };

export type ActivityValues = {
  name: string;
  recruitFrom: MomentValue;
  recruitTo: MomentValue;
  periodFrom: string;
  periodTo: string;
  place: string;
  joinMode: JoinMode;
  capacity: string;
  minParticipants: string;
  applyUrl: string;
  schedules: ScheduleValue[];
};

const EMPTY_MOMENT: MomentValue = { date: '', time: '' };

/**
 * 처음 값. 새 회차(source)면 이름은 다음 회차로 제안하고 장소 · 신청 링크를 옮기며,
 * withCapacity면 참여 방식 · 정원 · 최소 인원도, withSchedules면 일정도(날짜 그대로, 폼에서 고친다) 옮긴다. 모집 · 활동 기간은 새로 넣는다
 */
export function initialValues(
  source?: ActivityRecord,
  { withCapacity = false, withSchedules = false } = {},
): ActivityValues {
  const copied = source && withCapacity;
  return {
    name: source ? nextName(source.name) : '',
    recruitFrom: EMPTY_MOMENT,
    recruitTo: EMPTY_MOMENT,
    periodFrom: '',
    periodTo: '',
    place: source?.place?.short ?? source?.place?.name ?? '',
    joinMode: copied ? source.joinMode : 'APPROVAL',
    capacity: copied ? String(source.capacity ?? '') : '',
    minParticipants: copied ? String(source.minParticipants ?? '') : '',
    applyUrl: source?.applyUrl ?? '',
    schedules:
      source && withSchedules ? scheduleValuesOf(source.schedules) : [],
  };
}

/** 다음 회차 이름: 끝의 번호(2회차 · 17기 · 3)를 하나 올리고, 번호가 없으면 "2회차"를 붙인다 */
export function nextName(name: string) {
  const match = /(\d+)(회차|회|기|차)?$/.exec(name);
  if (!match) return `${name} 2회차`;
  return `${name.slice(0, match.index)}${Number(match[1]) + 1}${match[2] ?? ''}`;
}

const momentOf = ({ date, time }: MomentValue): Moment | null =>
  date ? { date, time: time || null } : null;

const dayOf = (date: string): Moment | null =>
  date ? { date, time: null } : null;

const countOf = (text: string) => (text.trim() ? Number(text) : null);

/** 서버 본문. 정원 · 최소 인원은 앱 참여에만, 신청 링크는 바깥 링크로 신청할 때만 싣는다(EXTERNAL에 정원을 넣으면 400) */
export function bodyOf(
  programId: string,
  values: ActivityValues,
): ActivityBody {
  const inApp = joinsInApp(values);
  const place = values.place.trim();
  return {
    programId,
    name: values.name.trim(),
    recruitment: {
      from: momentOf(values.recruitFrom),
      to: momentOf(values.recruitTo),
    },
    period: { from: dayOf(values.periodFrom), to: dayOf(values.periodTo) },
    place: place ? { name: place, short: place } : null,
    applyUrl: inApp ? null : withScheme(values.applyUrl.trim()) || null,
    schedules: schedulesBody(values.schedules),
    joinMode: values.joinMode,
    capacity: inApp ? countOf(values.capacity) : null,
    minParticipants: inApp ? countOf(values.minParticipants) : null,
  };
}

/** 폼에서 미리 막는 것(나머지는 서버가 400으로 알린다). 없으면 null */
export function problemOf(values: ActivityValues): string | null {
  if (!values.name.trim()) return '활동 이름을 넣어 주세요';
  if (joinsInApp(values) && !values.recruitTo.date)
    return '앱에서 참여를 받으려면 모집 마감을 넣어 주세요';
  const capacity = countOf(values.capacity);
  const min = countOf(values.minParticipants);
  if (joinsInApp(values) && capacity !== null && min !== null && min > capacity)
    return '최소 인원은 정원보다 클 수 없어요';
  return null;
}
