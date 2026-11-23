import {
  isOnline,
  type OccurrenceChange,
  type Place,
  type Schedule,
} from '../model/activity';

// 일정(회차)마다 다른 장소(계약 02 "장소와 온라인", 서버 캘린더 내보내기 CalendarEntries.kt와 같은 물려받기 규칙).
// 회차 장소 = 회차 장소 ?: 일정 장소 ?: (회차 · 일정에 접속 링크가 없을 때만) 활동 장소

const clean = (text: string | null | undefined) => text?.trim() ?? '';

/** 장소 이름 글: 이름, 없으면 짧은 꼴, 없으면 주소. 모두 비면 빈 글 */
export const placeName = (place: Place | null | undefined) =>
  clean(place?.name) || clean(place?.short) || clean(place?.address);

/** 장소가 있는지(이름 · 짧은 꼴 · 주소 가운데 하나라도 적혀 있다) */
export const hasPlace = (place: Place | null | undefined): place is Place =>
  placeName(place) !== '';

/** 같은 장소를 묶는 열쇠: 이름 + 주소(둘 다 공백을 다듬어) */
export const placeKey = (place: Place) =>
  `${clean(place.name)}\n${clean(place.address)}`;

/**
 * 회차(일정)의 실제 장소. 온라인만인 것은 null. online은 접속 링크가 있는지(isOnline: 링크를 볼 수 없어 onlineUrl이 null이어도
 * 온라인이면 true라 보는 사람에 따라 장소가 달라지지 않는다)
 */
export function effectivePlace(
  own: Place | null | undefined,
  online: boolean,
  activityPlace: Place | null | undefined,
): Place | null {
  if (hasPlace(own)) return own;
  if (online) return null;
  return hasPlace(activityPlace) ? activityPlace : null;
}

/** 한 장소의 일정 줄: 일정 하나, 또는 장소가 바뀐 회차 하나 */
export type PlaceUse = {
  key: string;
  schedule: Schedule;
  /** 장소가 바뀐 회차면 그 예외 */
  change: OccurrenceChange | null;
};

/** 장소 하나와 그 장소의 일정들 */
export type PlaceGroup = {
  key: string;
  place: Place;
  uses: PlaceUse[];
};

/**
 * 일정들의 장소를 같은 장소끼리 묶는다(일정 수 많은 순, 같으면 처음 나온 순).
 * 일정 수는 일정 단위로 세고(반복 일정 자체는 1개), 장소가 바뀐 회차는 그 회차의 장소 쪽에 1을 더한다. 온라인만인 일정은 뺀다
 */
export function placeGroupsOf(
  schedules: Schedule[],
  activityPlace: Place | null | undefined,
): PlaceGroup[] {
  const groups = new Map<string, PlaceGroup>();
  const add = (place: Place, use: PlaceUse) => {
    const key = placeKey(place);
    const group = groups.get(key);
    if (group) group.uses.push(use);
    else groups.set(key, { key, place, uses: [use] });
  };
  for (const schedule of schedules) {
    const own = effectivePlace(
      schedule.place,
      isOnline(schedule),
      activityPlace,
    );
    if (own) add(own, { key: schedule.id, schedule, change: null });
    for (const change of schedule.exceptions ?? []) {
      if (change.cancelled || !hasPlace(change.place)) continue;
      if (own && placeKey(own) === placeKey(change.place)) continue;
      add(change.place, {
        key: `${schedule.id}:${change.date}`,
        schedule,
        change,
      });
    }
  }
  return [...groups.values()]
    .map((group, index) => ({ group, index }))
    .sort(
      (a, b) => b.group.uses.length - a.group.uses.length || a.index - b.index,
    )
    .map(({ group }) => group);
}

/** 일정마다 장소가 다른지: 서로 다른 장소가 둘 이상 */
export const placesDiffer = (
  schedules: Schedule[],
  activityPlace: Place | null | undefined,
) => placeGroupsOf(schedules, activityPlace).length > 1;
