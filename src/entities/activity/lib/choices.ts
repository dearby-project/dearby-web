import type { ActivityRecord, TrackGroup } from '../model/activity';

// 구분(캠퍼스 · 트랙)의 "표시 규칙"(docs/api/activity.md): 고르기 전에는 항목이 덮어쓰는 칸의 값을 나열하지 않고
// 어떤 묶음을 골라야 볼 수 있는지로 안내한다. 이 웹은 아직 고르는 화면이 없어(#108) 모든 묶음이 "고르지 않음"이다.
// 그래서 남은 묶음은 그 칸을 덮어쓰는 항목이 하나라도 있는 묶음 전부다.

/** 항목이 덮어쓸 수 있는 칸(일정 제외) */
export type OverrideField =
  'place' | 'eligibility' | 'fee' | 'benefits' | 'period';

const names = (groups: TrackGroup[]) => groups.map((group) => group.name);

/** 그 칸을 덮어쓰는 항목이 있는 묶음의 이름(묶음 순서) */
export function groupsChanging(activity: ActivityRecord, field: OverrideField) {
  return names(
    activity.trackGroups.filter((group) =>
      group.tracks.some((track) => track.overrides[field] !== null),
    ),
  );
}

/** 그 기본 일정을 대신하는 일정을 가진 항목이 있는 묶음의 이름 */
export function groupsReplacing(activity: ActivityRecord, scheduleId: string) {
  return names(
    activity.trackGroups.filter((group) =>
      group.tracks.some((track) =>
        track.overrides.schedules.some(
          (schedule) => schedule.replacesScheduleId === scheduleId,
        ),
      ),
    ),
  );
}

/** 기본 일정에 더하는 일정을 가진 항목이 있는 묶음의 이름 */
export function groupsAdding(activity: ActivityRecord) {
  return names(
    activity.trackGroups.filter((group) =>
      group.tracks.some((track) =>
        track.overrides.schedules.some(
          (schedule) => schedule.replacesScheduleId === null,
        ),
      ),
    ),
  );
}

// 받침이 있으면 "을", 없으면 "를"(한글이 아닌 끝 글자는 "을(를)")
function object(word: string) {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return '을(를)';
  return code % 28 === 0 ? '를' : '을';
}

/** "캠퍼스·트랙을 선택하면 볼 수 있어요"(시안 ③-f). what은 "볼 수 있는 일정이에요" 같은 뒷말 */
export function chooseText(groupNames: string[], what = '볼 수 있어요') {
  const joined = groupNames.join('·');
  return `${joined}${object(joined)} 선택하면 ${what}`;
}
