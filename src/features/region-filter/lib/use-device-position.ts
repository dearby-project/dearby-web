'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { nearOf } from './condition';

/**
 * 기기 위치(브라우저 Geolocation). 계약 "지역으로 찾기": 사용자가 "내 주변"을 누를 때만 묻고, 그 요청에만 쓰며, 저장하지 않는다
 * (이 훅의 메모리 값뿐이라 화면을 떠나면 사라진다). 좌표는 소수 셋째 자리로 줄인 "위도,경도" 글(near)로만 내보낸다
 */
export type DevicePosition =
  | { status: 'idle' }
  | { status: 'asking' }
  | { status: 'ready'; near: string }
  /** 권한을 거절했다 */
  | { status: 'denied' }
  /** 위치를 얻지 못했다(기기 · 시간 초과 · 지원하지 않는 브라우저) */
  | { status: 'failed' };

/** "내 주변" 칩을 누른 직후 도착한 화면이 한 번 위치를 묻게 한다(주소만 열었을 때는 묻지 않는다) */
let armed = false;
export const armLocation = () => {
  armed = true;
};

export function useDevicePosition(active: boolean) {
  const [position, setPosition] = useState<DevicePosition>({ status: 'idle' });
  const busy = useRef(false);

  const request = useCallback(() => {
    if (busy.current) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setPosition({ status: 'failed' });
      return;
    }
    busy.current = true;
    setPosition({ status: 'asking' });
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        busy.current = false;
        setPosition({
          status: 'ready',
          near: nearOf(coords.latitude, coords.longitude),
        });
      },
      (error) => {
        busy.current = false;
        setPosition({
          status: error.code === error.PERMISSION_DENIED ? 'denied' : 'failed',
        });
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  }, []);

  // 칩을 눌러 왔거나, 이미 허용된 브라우저(뒤로 가기로 돌아옴)면 바로 얻는다. 그 밖에는 단추를 누를 때까지 묻지 않는다
  useEffect(() => {
    if (!active || position.status !== 'idle') return;
    if (armed) {
      armed = false;
      queueMicrotask(request);
      return;
    }
    let cancelled = false;
    navigator.permissions
      ?.query({ name: 'geolocation' })
      .then((result) => {
        if (!cancelled && result.state === 'granted') request();
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [active, position.status, request]);

  return { position, request };
}
