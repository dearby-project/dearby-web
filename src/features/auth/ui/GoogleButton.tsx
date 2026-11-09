'use client';

import { useEffect, useEffectEvent, useRef } from 'react';
import { apiPost } from '@/shared/api';
import { GOOGLE_CLIENT_ID } from '../config';
import { loadGoogleId } from '../lib/gis';

/**
 * 구글이 그리는 로그인 버튼(GIS, 높이 40). 그릴 때마다 서버에서 nonce(10분, 한 번만)를 새로 받아 넣는다.
 * 실패한 뒤 다시 하려면 key를 바꿔 새로 그린다.
 */
export function GoogleButton({
  onCredential,
  onUnavailable,
}: {
  onCredential: (idToken: string, nonce: string) => void;
  onUnavailable: (error: unknown) => void;
}) {
  const parentRef = useRef<HTMLDivElement>(null);
  const credential = useEffectEvent(onCredential);
  const unavailable = useEffectEvent(onUnavailable);

  useEffect(() => {
    let active = true;
    Promise.all([loadGoogleId(), apiPost<{ nonce: string }>('/v1/auth/google/nonce')])
      .then(([googleId, { nonce }]) => {
        const parent = parentRef.current;
        if (!active || !parent) return;
        googleId.initialize({
          client_id: GOOGLE_CLIENT_ID,
          nonce,
          ux_mode: 'popup',
          auto_select: false,
          callback: (response) => credential(response.credential, nonce),
        });
        googleId.renderButton(parent, {
          type: 'standard',
          theme: document.documentElement.classList.contains('dk') ? 'filled_black' : 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'pill',
          logo_alignment: 'center',
          locale: 'ko',
          width: Math.min(400, parent.offsetWidth),
        });
      })
      .catch((error: unknown) => {
        if (active) unavailable(error);
      });
    return () => {
      active = false;
    };
  }, []);

  return <div ref={parentRef} className="flex h-10 w-full justify-center" />;
}
