// 이메일 인증 링크를 보낸 주소를 이 브라우저에 잠시 둔다(Firebase 문서의 권장): 링크를 열 때 그 주소로 로그인하려면 필요하고,
// 같은 브라우저에서 열었다는 뜻이기도 하다. userId는 보낸 Dearby 계정이다: 다른 계정으로 로그인한 채 열면 자동으로 잇지 않는다.
// 인증이 끝나거나 새로 보내면 지운다. 다른 탭(연락처 시트가 열린 탭)은 storage 이벤트로 알아챈다

export type PendingEmail = { email: string; userId: string; at: number };

const KEY = 'dearby-email-pending';

/** 보내고 이 시간이 지나면 이어 가지 않는다(시트가 보낸 상태로 열리지 않고, 링크 페이지는 주소를 다시 받는다) */
export const PENDING_MS = 60 * 60_000;

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

/** 저장된 값을 글자 그대로 읽는다(useSyncExternalStore의 스냅샷은 같은 값이면 같은 글자여야 한다) */
export function readPendingEmailRaw() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function parsePendingEmail(raw: string | null): PendingEmail | null {
  try {
    const value = raw ? (JSON.parse(raw) as Partial<PendingEmail>) : null;
    return value &&
      typeof value.email === 'string' &&
      typeof value.userId === 'string' &&
      typeof value.at === 'number'
      ? (value as PendingEmail)
      : null;
  } catch {
    return null;
  }
}

export function savePendingEmail(pending: PendingEmail) {
  try {
    localStorage.setItem(KEY, JSON.stringify(pending));
  } catch {
    // 저장하지 못해도(비공개 창 등) 같은 기기 확인만 못 할 뿐이다: 링크 페이지가 주소를 다시 받는다
  }
  emit();
}

export function clearPendingEmail() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // 위와 같다
  }
  emit();
}

/** 이 탭과 다른 탭의 변경을 받는다 */
export function subscribePendingEmail(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}
