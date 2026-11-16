'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { codeFromHash } from '../lib/url';

// QR을 찍어 들어온 주소의 코드. 읽자마자 주소에서 지워(이력 · 주소창 · 공유에 남지 않게) 메모리에만 둔다.
// undefined는 아직 주소를 읽지 않았다는 뜻이고 null은 코드가 없다는 뜻이다
let scanned: string | null | undefined;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const publish = (code: string | null) => {
  scanned = code;
  listeners.forEach((listener) => listener());
};

function take() {
  const code = codeFromHash(window.location.hash);
  if (code) {
    // 주소의 조각만 지운다. Next가 이력에 둔 상태는 그대로 둔다
    window.history.replaceState(
      window.history.state,
      '',
      window.location.pathname + window.location.search,
    );
    publish(code);
  } else if (scanned === undefined) publish(null);
}

/** 다 쓴 코드(교환했거나 못 쓰는 코드)를 버린다 */
export const forgetScannedCode = () => publish(null);

/**
 * 주소의 조각(# 뒤)으로 들어온 교환 코드. 화면이 뜨면 읽고 주소에서 지운다. 같은 화면에서 다른 QR의 주소로 바뀌어도 다시 읽는다.
 * 서버가 그린 화면과 어긋나지 않게 처음에는 undefined(읽는 중)다
 */
export function useScannedCode() {
  useEffect(() => {
    take();
    window.addEventListener('hashchange', take);
    return () => window.removeEventListener('hashchange', take);
  }, []);
  return useSyncExternalStore(
    subscribe,
    () => scanned,
    () => undefined,
  );
}
