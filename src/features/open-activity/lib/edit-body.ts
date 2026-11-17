import {
  joinsInApp,
  repeatBody,
  repeatRuleOf,
  type ActivityInput,
  type ActivityRecord,
  type Place,
  type Schedule,
  type ScheduleInput,
  type ScheduleRepeat,
  type TrackGroup,
} from '@/entities/activity';
import { withScheme } from '@/shared/lib';
import { problemOf, type ActivityValues } from './activity-body';
import {
  newKey,
  onlineUrlOf,
  placeTextOf,
  scheduleValueOf,
  sortedSchedules,
  type ScheduleValue,
} from './schedule';

// 활동 고치기(PUT /v1/activities/{id}, 전체 바꾸기, docs/api/activity.md "PUT /v1/activities/{id}"):
// 받은 활동을 폼 값으로 펴고, 저장할 때 받은 활동 위에 고친 칸만 바꿔 통째로 되돌려 보낸다.
// 폼에 없는 칸(상태 선택지 · 선발 단계 · 일정이 가리키는 단계 · 글자 날짜 · 장소의 주소와 좌표 · 항목의 덮어쓰기 · 활동 기간)은 받은 그대로 싣는다.
// 일정 · 선택지 · 구분 · 항목 · 일정그룹 · 단계의 id를 그대로 두어야 그 행과 거기 달린 기록(단계 기록 · 회차 예외 · 보강 · 시간표)이 남는다.
// 쉬는 날 · 회차 예외 · 보강 · 관련 활동 · 연락처 공유 · 트랙 설정 · 팀 설정 · 결과를 알리는 방식은 따로 된 주소라 본문에 없다(서버가 그대로 둔다)

export type GroupMode = NonNullable<TrackGroup['mode']>;

/** 구분의 트랙 하나. key는 화면의 구별 값이고 저장된 트랙은 서버 id와 같다 */
export type TrackValue = { key: string; id?: string; name: string };

/** 구분 하나(이름 · 방식 · 트랙). 종류(label) · 아이콘은 이 화면이 고르지 않고 받은 값(새 구분은 TRACK · 없음)을 보낸다 */
export type GroupValue = {
  key: string;
  id?: string;
  label: TrackGroup['label'];
  name: string;
  icon: TrackGroup['icon'];
  mode: GroupMode;
  tracks: TrackValue[];
};

export type EditValues = ActivityValues & {
  officialUrl: string;
  /** 한 줄에 하나 */
  eligibility: string;
  preferredEligibility: string;
  fee: string;
  /** 한 줄에 하나 */
  benefits: string;
  groups: GroupValue[];
};

export const MODE_NAMES: Record<GroupMode, string> = {
  APPLY: '지원할 때 고름',
  ASSIGN: '호스트가 배정',
  PICK: '골라 담기',
};

export const newTrack = (name = ''): TrackValue => ({ key: newKey(), name });

/** 새 구분: 지원할 때 고르는 트랙 묶음(서버는 새 구분의 방식을 꼭 받는다) */
export const newGroup = (): GroupValue => ({
  key: newKey(),
  label: 'TRACK',
  name: '',
  icon: null,
  mode: 'APPLY',
  tracks: [newTrack()],
});

const lines = (list: string[] | null | undefined) => (list ?? []).join('\n');

const momentValue = (moment: { date: string; time: string | null } | null) => ({
  date: moment?.date ?? '',
  time: moment?.time ?? '',
});

/** 받은 일정 하나 → 폼 값(받은 일정과 붙인 트랙 · 가리키는 단계를 함께 든다) */
const valueOf = (schedule: Schedule, targets: string[]): ScheduleValue => ({
  ...scheduleValueOf(schedule),
  origin: schedule,
  targets,
  stage: schedule.stage
    ? { index: schedule.stage.index, role: schedule.stage.role }
    : null,
});

/** 받은 활동 → 고치기 폼 값. 일정은 기본 일정 · 트랙 하나의 일정 · 일정그룹을 한 목록으로 펴고 붙인 트랙을 targets로 든다 */
export function editValuesOf(activity: ActivityRecord): EditValues {
  const inApp = joinsInApp(activity);
  return {
    name: activity.name,
    recruitFrom: momentValue(activity.recruitment.from),
    recruitTo: momentValue(activity.recruitment.to),
    place: placeTextOf(activity.place),
    joinMode: activity.joinMode,
    capacity: inApp ? String(activity.capacity ?? '') : '',
    minParticipants: inApp ? String(activity.minParticipants ?? '') : '',
    applyUrl: activity.applyUrl ?? '',
    schedules: [
      ...activity.schedules.map((schedule) => valueOf(schedule, [])),
      ...activity.trackGroups.flatMap((group) =>
        group.tracks.flatMap((track) =>
          track.overrides.schedules.map((schedule) =>
            valueOf(schedule, [track.id]),
          ),
        ),
      ),
      ...(activity.scheduleGroups ?? []).flatMap((group) =>
        group.schedules.map((schedule) => valueOf(schedule, group.trackIds)),
      ),
    ],
    officialUrl: activity.officialUrl ?? '',
    eligibility: lines(activity.eligibility),
    preferredEligibility: lines(activity.preferredEligibility),
    fee: activity.fee ?? '',
    benefits: lines(activity.benefits),
    groups: activity.trackGroups.map((group) => ({
      key: group.id,
      id: group.id,
      label: group.label,
      name: group.name,
      icon: group.icon,
      mode: group.mode ?? 'APPLY',
      tracks: group.tracks.map((track) => ({
        key: track.id,
        id: track.id,
        name: track.name,
      })),
    })),
  };
}

/** 한 줄에 하나인 입력 → 목록(앞뒤 공백을 지우고 빈 줄은 버린다) */
export const parseLines = (text: string) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

const textOrNull = (text: string) => text.trim() || null;

/** 장소를 보낼 꼴: 응답에만 있는 시 · 도 코드(regionCode)는 뺀다 */
const placeInput = (place: Partial<Place> | null): Partial<Place> | null =>
  place && {
    name: place.name ?? null,
    address: place.address ?? null,
    short: place.short ?? null,
    lat: place.lat ?? null,
    lng: place.lng ?? null,
  };

/** 장소 칸의 글이 받은 그대로면 받은 장소(주소 · 좌표 포함), 바뀌었으면 그 글을 이름 · 짧은 꼴로, 비면 없음 */
const placeFrom = (text: string, origin: Partial<Place> | null | undefined) => {
  const trimmed = text.trim();
  if (origin && trimmed === placeTextOf(origin)) return placeInput(origin);
  return trimmed ? { name: trimmed, short: trimmed } : null;
};

/** 받은 반복 규칙을 요청 꼴로: 응답의 매월 · 매년 날은 세 칸이 다 오고(쓰지 않는 칸 null) 요청은 한쪽만 받는다 */
export function repeatInput(repeat: ScheduleRepeat): ScheduleRepeat {
  const { monthly } = repeat;
  return {
    frequency: repeat.frequency,
    interval: repeat.interval,
    weekdays: repeat.weekdays ?? [],
    monthly: !monthly
      ? null
      : monthly.day != null
        ? { day: monthly.day }
        : { nth: monthly.nth, weekday: monthly.weekday },
    month: repeat.month,
    until: repeat.until,
    count: repeat.count,
    skipDates: repeat.skipDates,
  };
}

/** 폼의 반복이 받은 것과 같으면 받은 규칙을, 바뀌었으면 폼의 규칙을 보낸다(같은 뜻의 다른 꼴로 바꿔 보내지 않게) */
function repeatOf(value: ScheduleValue): ScheduleRepeat | null {
  if (!value.repeat) return null;
  const origin = value.origin?.repeat;
  if (
    origin &&
    JSON.stringify(repeatRuleOf(origin)) === JSON.stringify(value.repeat)
  )
    return repeatInput(origin);
  return repeatBody(value.repeat);
}

/** 일정 하나의 본문. 상태 선택지(id 포함) · 글자 날짜는 받은 그대로, 단계는 단계를 적은 활동의 선발 과정 일정만 */
function scheduleInput(
  value: ScheduleValue,
  hasStages: boolean,
): ScheduleInput {
  const origin = value.origin;
  const dated = Boolean(value.date);
  const selection = value.phase === 'SELECTION';
  return {
    ...(origin && { id: origin.id }),
    phase: value.phase,
    title: value.title.trim(),
    from: dated
      ? { date: value.date, time: value.allDay ? null : value.time || null }
      : null,
    to:
      dated && value.endDate
        ? {
            date: value.endDate,
            time: value.allDay ? null : value.endTime || null,
          }
        : null,
    dateLabel: dated ? null : (origin?.dateLabel ?? null),
    // 상태 선택지는 선발 과정 일정에만(활동 일정에 보내면 400). 고른 사람이 있는 선택지를 빼면 서버가 409로 막는다
    statusOptions: selection ? (origin?.statusOptions ?? []) : [],
    place: placeFrom(value.place, origin?.place),
    onlineUrl: onlineUrlOf(value) || null,
    // 반복은 날짜가 있는 활동 일정에만
    repeat: !selection && dated ? repeatOf(value) : null,
    stage: selection && hasStages ? (value.stage ?? null) : null,
  };
}

/** 모든 트랙(구분 순서, 구분 안에서는 트랙 순서) */
const allTracks = (groups: GroupValue[]) =>
  groups.flatMap((group) => group.tracks.map((track) => ({ group, track })));

/** 일정에 붙인 트랙 가운데 아직 있는 것(트랙을 지우면 일정에서 떨어진다, 계약 "트랙을 지우면 … 트랙이 떨어집니다"), 트랙 순서로 */
export function liveTargets(value: ScheduleValue, groups: GroupValue[]) {
  const targets = new Set(value.targets ?? []);
  return allTracks(groups).filter(({ track }) => targets.has(track.key));
}

/** 일정 줄 앞에 붙일 대상 글("서울 · AI"). 같은 구분의 트랙이 여럿이면 "서울 또는 대전" */
export function targetText(value: ScheduleValue, groups: GroupValue[]) {
  const live = liveTargets(value, groups);
  return groups
    .map((group) =>
      live
        .filter((item) => item.group.key === group.key)
        .map((item) => item.track.name.trim())
        .join(' 또는 '),
    )
    .filter(Boolean)
    .join(' · ');
}

/** 받은 활동 위에 폼 값을 얹은 고치기 본문 */
export function editBodyOf(
  activity: ActivityRecord,
  values: EditValues,
): ActivityInput {
  const inApp = joinsInApp(values);
  const hasStages = (activity.selectionStages ?? []).length > 0;
  const write = (value: ScheduleValue) => scheduleInput(value, hasStages);
  const ordered = sortedSchedules(values.schedules);
  const targetsOf = (value: ScheduleValue) =>
    liveTargets(value, values.groups).map(({ track }) => track);

  const base = ordered.filter((value) => targetsOf(value).length === 0);
  const single = (key: string) =>
    ordered.filter((value) => {
      const targets = targetsOf(value);
      return targets.length === 1 && targets[0].key === key;
    });
  // 트랙 둘 이상을 붙인 일정은 붙인 트랙 조합마다 일정그룹 하나. 받은 그룹과 조합이 같으면 그 그룹 id를 둔다
  const combos = new Map<
    string,
    { ids: string[]; schedules: ScheduleValue[] }
  >();
  for (const value of ordered) {
    const targets = targetsOf(value);
    if (targets.length < 2) continue;
    const ids = targets.map((track) => track.id ?? track.key);
    const key = [...ids].sort().join(',');
    const combo = combos.get(key) ?? { ids, schedules: [] };
    combo.schedules.push(value);
    combos.set(key, combo);
  }
  const groupIdOf = (ids: string[]) =>
    (activity.scheduleGroups ?? []).find(
      (group) =>
        [...group.trackIds].sort().join(',') === [...ids].sort().join(','),
    )?.id;
  const overridesOf = (id: string | undefined) =>
    activity.trackGroups
      .flatMap((group) => group.tracks)
      .find((track) => track.id === id)?.overrides;

  return {
    programId: activity.programId,
    name: values.name.trim(),
    recruitment: {
      from: values.recruitFrom.date
        ? {
            date: values.recruitFrom.date,
            time: values.recruitFrom.time || null,
          }
        : null,
      to: values.recruitTo.date
        ? { date: values.recruitTo.date, time: values.recruitTo.time || null }
        : null,
    },
    // 사용자가 연 프로그램의 활동은 서버가 활동 일정으로 다시 정하고, 조직 프로그램의 활동은 받은 기간을 그대로 둔다
    period: activity.period,
    place: placeFrom(values.place, activity.place),
    // 앱 참여로 바꿔도 받은 신청 링크는 지우지 않는다(폼에서 보이지 않을 뿐이다)
    applyUrl: inApp
      ? activity.applyUrl
      : withScheme(values.applyUrl.trim()) || null,
    officialUrl: withScheme(values.officialUrl.trim()) || null,
    eligibility: parseLines(values.eligibility),
    preferredEligibility: parseLines(values.preferredEligibility),
    fee: textOrNull(values.fee),
    benefits: parseLines(values.benefits),
    schedules: base.map(write),
    trackGroups: values.groups.map((group) => ({
      ...(group.id && { id: group.id }),
      label: group.label,
      name: group.name.trim(),
      icon: group.icon,
      mode: group.mode,
      tracks: group.tracks.map((track) => {
        const overrides = overridesOf(track.id);
        return {
          ...(track.id && { id: track.id }),
          name: track.name.trim(),
          // 일정 밖의 덮어쓰기(장소 · 자격 · 참여비 · 혜택 · 기간)는 이 화면이 고치지 않아 받은 그대로
          overrides: {
            place: placeInput(overrides?.place ?? null),
            eligibility: overrides?.eligibility ?? null,
            preferredEligibility: overrides?.preferredEligibility ?? null,
            fee: overrides?.fee ?? null,
            benefits: overrides?.benefits ?? null,
            period: overrides?.period ?? null,
            schedules: single(track.key).map(write),
          },
        };
      }),
    })),
    scheduleGroups: [...combos.values()].map(({ ids, schedules }) => {
      const id = groupIdOf(ids);
      return {
        ...(id && { id }),
        trackIds: ids,
        schedules: schedules.map(write),
      };
    }),
    selectionStages: (activity.selectionStages ?? []).map(({ id, name }) => ({
      id,
      name,
    })),
    joinMode: values.joinMode,
    capacity: inApp ? countOf(values.capacity) : null,
    minParticipants: inApp ? countOf(values.minParticipants) : null,
  };
}

const countOf = (text: string) => (text.trim() ? Number(text) : null);

const sameName = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

/** 구분 시트에서 막을 것(서버 규칙: 이름 20자 · 트랙 1~20개 · 트랙 이름 30자 · 한 구분 안에서 같은 이름 없음). 없으면 null */
export function groupProblem(group: GroupValue, others: GroupValue[]) {
  if (!group.name.trim()) return '구분 이름을 넣어 주세요';
  if (others.some((other) => sameName(other.name, group.name)))
    return '같은 이름의 구분이 있어요';
  if (group.tracks.length === 0) return '트랙을 하나 이상 넣어 주세요';
  if (group.tracks.some((track) => !track.name.trim()))
    return '트랙 이름을 넣어 주세요';
  if (
    group.tracks.some((track, index) =>
      group.tracks.some(
        (other, j) => j < index && sameName(other.name, track.name),
      ),
    )
  )
    return '같은 이름의 트랙이 있어요';
  return null;
}

/** 저장 전에 막을 것(나머지는 서버가 400 · 409로 알린다). 없으면 null */
export function editProblemOf(
  activity: ActivityRecord,
  values: EditValues,
): string | null {
  const base = problemOf(values);
  if (base) return base;
  for (const group of values.groups) {
    const problem = groupProblem(
      group,
      values.groups.filter((other) => other.key !== group.key),
    );
    if (problem) return problem;
  }
  const hasStages = (activity.selectionStages ?? []).length > 0;
  for (const value of values.schedules) {
    const title = value.title.trim();
    const targets = liveTargets(value, values.groups);
    if (targets.some(({ group }) => group.mode === 'PICK'))
      return `골라 담기 구분의 트랙에는 일정을 붙일 수 없어요 · ${title}`;
    if (
      value.phase === 'SELECTION' &&
      targets.some(({ group }) => group.mode === 'ASSIGN')
    )
      return `선발 과정 일정에는 호스트가 배정하는 트랙을 붙일 수 없어요 · ${title}`;
    if (targets.length > 1 && targets.some(({ track }) => !track.id))
      return `새 트랙 여러 개에 붙인 일정은 트랙을 먼저 저장한 뒤 붙여 주세요 · ${title}`;
    if (hasStages && value.phase === 'SELECTION' && !value.stage)
      return `선발 단계를 골라 주세요 · ${title}`;
  }
  return null;
}
