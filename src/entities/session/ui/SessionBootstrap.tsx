'use client';

import { useEffect } from 'react';
import { isPopupReturn } from '@/shared/lib';
import { refreshSession } from '../api/session';

/**
 * 처음 열 때 쿠키로 refresh해서 로그인 상태를 되찾는다. 앱 공급자에 한 번 둔다.
 * 팝업으로 받은 인가의 콜백 창은 보내지 않는다(#79): 그 창은 code를 연 쪽에 넘기고 바로 닫히는데,
 * refresh가 서버에서 회전된 뒤 응답(새 쿠키)을 받기 전에 닫히면 쿠키에 이미 쓴 토큰이 남아 연 쪽이 다음 refresh에서 로그아웃된다
 */
export function SessionBootstrap() {
  useEffect(() => {
    if (!isPopupReturn()) void refreshSession();
  }, []);
  return null;
}
