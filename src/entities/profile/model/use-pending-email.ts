'use client';

import { useMemo, useSyncExternalStore } from 'react';
import {
  parsePendingEmail,
  PENDING_MS,
  readPendingEmailRaw,
  subscribePendingEmail,
  type PendingEmail,
} from '../lib/email-pending';

/** 보낸 지 PENDING_MS 안인지(시각을 읽는 함수라 렌더 밖에 둔다) */
const fresh = (pending: PendingEmail) => Date.now() - pending.at < PENDING_MS;

/** 이 브라우저에 남긴, 인증 링크를 보낸 주소(다른 탭의 변경도 따라온다). 없거나 오래됐으면 null */
export function usePendingEmail() {
  const raw = useSyncExternalStore(
    subscribePendingEmail,
    readPendingEmailRaw,
    () => null,
  );
  return useMemo(() => {
    const pending = parsePendingEmail(raw);
    return pending && fresh(pending) ? pending : null;
  }, [raw]);
}
