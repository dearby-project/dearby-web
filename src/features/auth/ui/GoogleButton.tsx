'use client';

import { useEffect, useRef } from 'react';
import { useIsDark } from '@/shared/lib';
import { useGoogleReady } from '../model/google';

/**
 * 구글이 그리는 로그인 버튼(GIS, 높이 40, 구글 브랜드 규칙을 GIS가 지킨다). One Tap과 같은 GIS 설정·nonce를 쓰고(model/google),
 * nonce를 새로 받으면 다시 그린다. 다크로 바뀌면 같은 nonce로 색만 다시 그린다. 받은 증표는 model/google이 로그인에 쓴다.
 */
export function GoogleButton({
  onUnavailable,
}: {
  onUnavailable: (error: unknown) => void;
}) {
  const parentRef = useRef<HTMLDivElement>(null);
  const ready = useGoogleReady(true, onUnavailable);
  const dark = useIsDark();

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
