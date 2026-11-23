/**
 * 화면을 옮기지 않고 주소만 바꾼다(계약 "상세의 주소와 공유하기": 홈의 두 칸 상세 · 대기열의 시트처럼 그 자리에서 연 상세도 주소창은 상세 주소).
 * Next가 history.pushState · replaceState를 usePathname에 반영하고, 그 칸으로 돌아오면(뒤로 · 앞으로) 지금 화면을 그대로 둔다.
 * 그 주소를 새로 열면 Next가 진짜 상세 화면을 그린다. key는 이력 칸에 남겨 "이 칸은 그 자리에서 연 상세"임을 알아본다
 */
export function pushInPlace(path: string, key: string, value: unknown = true) {
  window.history.pushState({ [key]: value }, '', path);
}

/** 지금 이력 칸을 그 자리에서 연 다른 상세로 바꾼다(같은 칸에서 다른 행을 고름) */
export function replaceInPlace(
  path: string,
  key: string,
  value: unknown = true,
) {
  window.history.replaceState({ [key]: value }, '', path);
}

/** 지금 이력 칸에 남긴 값. 없으면 undefined */
export function inPlaceValue(key: string): unknown {
  const state: unknown = window.history.state;
  return state && typeof state === 'object'
    ? (state as Record<string, unknown>)[key]
    : undefined;
}

/** 지금 이력 칸에 표시를 더하거나(value) 지운다(undefined). 주소는 그대로다 */
export function markEntry(key: string, value: unknown) {
  const state: unknown = window.history.state;
  const next: Record<string, unknown> = {
    ...(state && typeof state === 'object' ? state : {}),
  };
  if (value === undefined) delete next[key];
  else next[key] = value;
  window.history.replaceState(next, '');
}
