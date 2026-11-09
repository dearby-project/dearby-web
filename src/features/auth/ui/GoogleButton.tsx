'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { apiPost } from '@/shared/api';
import { useIsDark } from '@/shared/lib';
import { GOOGLE_CLIENT_ID } from '../config';
import { loadGoogleId } from '../lib/gis';

type GoogleId = Awaited<ReturnType<typeof loadGoogleId>>;

/**
 * 구글이 그리는 로그인 버튼(GIS, 높이 40, 구글 브랜드 규칙을 GIS가 지킨다). 그릴 때 서버에서 nonce(10분, 한 번만)를 새로 받아 넣는다.
 * 다크로 바뀌면 같은 nonce로 색만 다시 그린다. 실패한 뒤 다시 하려면 key를 바꿔 새로 그린다.
 */
export function GoogleButton({
  onCredential,
  onUnavailable,
}: {
  onCredential: (idToken: string, nonce: string) => void;
  onUnavailable: (error: unknown) => void;
}) {
  const parentRef = useRef<HTMLDivElement>(null);
  const [googleId, setGoogleId] = useState<GoogleId | null>(null);
  const dark = useIsDark();
  const credential = useEffectEvent(onCredential);
  const unavailable = useEffectEvent(onUnavailable);

  useEffect(() => {
    let active = true;
    Promise.all([
      loadGoogleId(),
      apiPost<{ nonce: string }>('/v1/auth/google/nonce'),
    ])
      .then(([id, { nonce }]) => {
        if (!active) return;
        id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          nonce,
          ux_mode: 'popup',
          auto_select: false,
          callback: (response) => credential(response.credential, nonce),
        });
        setGoogleId(id);
      })
      .catch((error: unknown) => {
        if (active) unavailable(error);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const parent = parentRef.current;
    if (!googleId || !parent) return;
    parent.replaceChildren();
    googleId.renderButton(parent, {
      type: 'standard',
      theme: dark ? 'filled_black' : 'outline',
      size: 'large',
      text: 'continue_with',
      shape: 'pill',
      logo_alignment: 'center',
      locale: 'ko',
      width: Math.min(400, parent.offsetWidth),
    });
  }, [googleId, dark]);

  // GIS 버튼 iframe 안은 light라, 다크 페이지의 color-scheme을 물려받으면 브라우저가 iframe 뒤를 흰 바탕으로 칠한다(#15). 이 자리만 light로 둔다
  return (
    <div
      ref={parentRef}
      className="flex h-10 w-full justify-center scheme-light"
    />
  );
}
