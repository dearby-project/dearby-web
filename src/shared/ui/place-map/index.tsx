'use client';

import dynamic from 'next/dynamic';
import type { PlaceMapProps } from './PlaceMapInner';

/** 지도는 브라우저에서만 돈다(Leaflet): 필요한 화면이 열릴 때 따로 불러온다 */
const LazyMap = dynamic(() => import('./PlaceMapInner'), { ssr: false });

/**
 * 핀 하나가 있는 지도. onPick을 주면 편집 지도(지도를 눌러 · 핀을 끌어 옮김), 안 주면 읽기 전용(끌기 · 스크롤 확대 끔).
 * 불러오는 동안 같은 높이의 빈 자리를 둔다
 */
export function PlaceMap({
  height = 220,
  ...props
}: Omit<PlaceMapProps, 'height'> & { height?: number }) {
  return (
    <div style={{ height }} className="rounded-lg bg-accent/40">
      <LazyMap {...props} height={height} />
    </div>
  );
}
