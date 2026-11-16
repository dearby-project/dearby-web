// 방문자가 고른 트랙을 이 기기에 기억한다(계약 "트랙을 골라야 일정이 보입니다": 다시 열 때 그대로 둔다). 열쇠는 활동 id다.
// 저장소를 못 쓰는 브라우저(사생활 보호 모드, 꺼 둔 저장소)에서는 기억하지 않을 뿐 화면은 그대로 돈다
const key = (activityId: string) => `dearby:tracks:${activityId}`;

/** 기억해 둔 항목 id들. 없거나 읽지 못하면 null */
export function readRememberedTracks(activityId: string): string[] | null {
  try {
    const value: unknown = JSON.parse(
      window.localStorage.getItem(key(activityId)) ?? 'null',
    );
    return Array.isArray(value) &&
      value.every((item) => typeof item === 'string')
      ? value
      : null;
  } catch {
    return null;
  }
}

export function rememberTracks(activityId: string, trackIds: string[]) {
  try {
    window.localStorage.setItem(key(activityId), JSON.stringify(trackIds));
  } catch {
    // 기억하지 못해도 이번 화면은 고른 대로 보인다
  }
}
