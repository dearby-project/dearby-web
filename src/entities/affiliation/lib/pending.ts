// 소속 인증 메일을 보낸 주소를 이 브라우저에 잠시 둔다(프로필 이메일 인증의 email-pending과 같은 까닭, 열쇠는 따로).
// 링크를 열 때 그 주소로 Firebase에 로그인해야 하고, 보낸 Dearby 계정 · 조직이 맞을 때만 자동으로 잇는다

export type PendingAffiliation = {
  email: string;
  userId: string;
  organizationId: string;
  organizationName: string;
  at: number;
};

const KEY = 'dearby-affiliation-pending';

/** 보내고 이 시간이 지나면 자동으로 잇지 않는다(링크 페이지가 주소를 다시 받는다) */
export const AFFILIATION_PENDING_MS = 60 * 60_000;

export function readPendingAffiliation(): PendingAffiliation | null {
  try {
    const raw = localStorage.getItem(KEY);
    const value = raw ? (JSON.parse(raw) as Partial<PendingAffiliation>) : null;
    return value &&
      typeof value.email === 'string' &&
      typeof value.userId === 'string' &&
      typeof value.organizationId === 'string' &&
      typeof value.at === 'number' &&
      Date.now() - value.at < AFFILIATION_PENDING_MS
      ? (value as PendingAffiliation)
      : null;
  } catch {
    return null;
  }
}

export function savePendingAffiliation(pending: PendingAffiliation) {
  try {
    localStorage.setItem(KEY, JSON.stringify(pending));
  } catch {
    // 저장하지 못해도 링크 페이지가 주소를 다시 받는다
  }
}

export function clearPendingAffiliation() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // 위와 같다
  }
}
