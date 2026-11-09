'use client';

import { useEffect, useRef } from 'react';
import { useSession } from '@/entities/session';
import { useIsDark } from '@/shared/lib';
import {
  receiveGoogleCredential,
  useGoogleReady,
  type GoogleCredential,
} from '../model/google';

/**
 * 구글이 그리는 로그인 버튼(GIS, 높이 40, 구글 브랜드 규칙을 GIS가 지킨다). One Tap과 같은 GIS 설정·nonce를 쓰고(model/google),
 * nonce를 새로 받으면 다시 그린다. 다크로 바뀌면 같은 nonce로 색만 다시 그린다. 받은 증표는 model/google이 로그인에 쓴다.
 * onCredential을 주면(설정의 연결, 로그인한 상태) 로그인하지 않고 받은 증표를 그리로 넘긴다
 */
export function GoogleButton({
  onUnavailable,
  onCredential,
}: {
  onUnavailable: (error: unknown) => void;
  onCredential?: (credential: GoogleCredential) => void;
}) {
  const parentRef = useRef<HTMLDivElement>(null);
  // 로그인 버튼은 로그인하지 않았을 때만 nonce를 받는다(로그인한 뒤 시트가 닫히는 동안 새로 받지 않게)
  const signedOut = useSession((state) => state.status === 'signedOut');
  const ready = useGoogleReady(onCredential ? true : signedOut, onUnavailable);
  const dark = useIsDark();

  useEffect(
    () => onCredential && receiveGoogleCredential(onCredential),
    [onCredential],
  );

  useEffect(() => {
    const parent = parentRef.current;
    if (!ready || !parent) return;
    parent.replaceChildren();
    ready.id.renderButton(parent, {
      type: 'standard',
      theme: dark ? 'filled_black' : 'outline',
      size: 'large',
      text: 'continue_with',
      shape: 'pill',
      logo_alignment: 'center',
      locale: 'ko',
      width: Math.min(400, parent.offsetWidth),
    });
  }, [ready, dark]);

  // GIS 버튼 iframe 안은 light라, 다크 페이지의 color-scheme을 물려받으면 브라우저가 iframe 뒤를 흰 바탕으로 칠한다(#15). 이 자리만 light로 둔다
  return (
    <div
      ref={parentRef}
      className="flex h-10 w-full justify-center scheme-light"
    />
  );
}
