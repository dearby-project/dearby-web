'use client';

import { Icon } from '@dearby/design-system';
import { PlaceMap } from '@/shared/ui';
import { mapLinkOf } from '../lib/value';

/**
 * 장소의 지도(읽기 전용): 좌표가 있을 때만, 핀 하나와 "지도 앱에서 열기"(지도 서비스의 웹 페이지, 새 탭).
 * 지도를 누르거나 핀을 눌러도 같은 곳으로 간다. 좌표가 없으면(글자 주소만) 아무것도 그리지 않는다
 */
export function PlaceMapCard({
  place,
  height = 200,
}: {
  place: {
    name: string | null;
    address: string | null;
    lat: number | null;
    lng: number | null;
  } | null;
  height?: number;
}) {
  if (!place || place.lat === null || place.lng === null) return null;
  const href = mapLinkOf({ ...place, lat: place.lat, lng: place.lng });
  return (
    <div className="mt-3 flex flex-col gap-2">
      <PlaceMap
        height={height}
        label={`${place.name ?? place.address ?? '장소'} 지도`}
        lat={place.lat}
        lng={place.lng}
        onOpen={() => window.open(href, '_blank', 'noopener,noreferrer')}
      />
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1.5 self-start text-body font-semibold text-accent-foreground"
      >
        <Icon name="map" className="size-4" />
        지도 앱에서 열기
        <span className="sr-only">, 새 창</span>
      </a>
    </div>
  );
}
