'use client';

import { useEffect, useId, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

/** 브이월드 인증키(공개 값, 발급 때 등록한 도메인에서만 동작한다). 비면 OSM 타일 */
const VWORLD_KEY = process.env.NEXT_PUBLIC_VWORLD_KEY?.trim();

const OSM_CREDIT =
  '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap 기여자</a>';
const VWORLD_CREDIT =
  '© <a href="https://www.vworld.kr" target="_blank" rel="noreferrer">VWorld</a>(국토교통부)';

/** 좌표가 없을 때 보는 곳: 한국 전체 */
const KOREA: L.LatLngTuple = [36.2, 127.8];
const KOREA_ZOOM = 6;
/** 핀이 있을 때의 확대(건물이 보이는 정도) */
const PIN_ZOOM = 16;

/** 핀: 디자인 시스템 primary 색 물방울(두 모드 같은 색) */
const PIN = L.divIcon({
  className: 'place-pin',
  html: `<svg viewBox="0 0 32 40" width="32" height="40" aria-hidden="true" style="display:block;filter:drop-shadow(0 2px 3px rgba(0,0,0,.3))"><path d="M16 1C8.3 1 2 7.2 2 14.8 2 25 16 39 16 39s14-14 14-24.2C30 7.2 23.7 1 16 1z" fill="var(--primary)" stroke="#fff" stroke-width="2"/><circle cx="16" cy="14.5" r="5" fill="#fff"/></svg>`,
  iconSize: [32, 40],
  iconAnchor: [16, 39],
});

const round = (value: number) => Math.round(value * 1e6) / 1e6;

/** 방향키로 핀을 옮기는 걸음(화면 px): 기본 · Shift와 함께 */
const KEY_STEP = 8;
const KEY_STEP_BIG = 48;
/** 키를 멈춘 뒤 이만큼(ms) 지나야 좌표를 넘긴다(키마다 주소를 다시 찾지 않게) */
const KEY_SETTLE = 500;
const ARROWS: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};
const PIN_HINT =
  '방향키로 핀을 옮길 수 있어요. Shift를 함께 누르면 더 크게 옮겨요';

export type PlaceMapProps = {
  lat: number | null;
  lng: number | null;
  /** 지도를 누르거나 핀을 끌어 놓았을 때(편집). 주면 편집 지도, 없으면 읽기 전용(끌기 · 스크롤 확대 끔) */
  onPick?: (lat: number, lng: number) => void;
  /** 읽기 전용에서 지도 · 핀을 눌렀을 때 */
  onOpen?: () => void;
  /** 지도 영역의 이름(보조 기술) */
  label: string;
  /** 지도 높이(px) */
  height: number;
};

/**
 * 장소 지도(Leaflet): 핀 하나. 브이월드 배경지도(키가 있을 때, 타일이 오류면 OSM으로 바꾼다)와 OSM 타일.
 * 오른쪽 아래 출처는 늘 보이고 "© OpenStreetMap 기여자"는 타일과 상관없이 늘 넣는다(좌표가 Nominatim에서 왔을 수 있다).
 * 브라우저에서만 돈다: 부르는 쪽은 `PlaceMap`(지연 불러오기)을 쓴다
 */
export default function PlaceMapInner({
  lat,
  lng,
  onPick,
  onOpen,
  label,
  height,
}: PlaceMapProps) {
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const marker = useRef<L.Marker | null>(null);
  /** 사용자가 지도에서 찍거나 끈 마지막 점: 그 점으로 들어온 좌표는 지도를 옮기지 않는다 */
  const picked = useRef<[number, number] | null>(null);
  const callbacks = useRef({ onPick, onOpen });
  const editable = Boolean(onPick);
  const hintId = useId();
  /** 키로 옮긴 결과를 화면 읽기 프로그램에 알린다 */
  const [announce, setAnnounce] = useState('');
  /** 키로 옮기다 멈추길 기다리는 좌표와 그 타이머 */
  const pending = useRef<{ timer: number; at: [number, number] } | null>(null);

  useEffect(() => {
    callbacks.current = { onPick, onOpen };
  }, [onPick, onOpen]);

  // 지도 만들기(편집 여부가 바뀌면 다시 만든다)
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const instance = L.map(element, {
      center: KOREA,
      zoom: KOREA_ZOOM,
      minZoom: 6,
      maxZoom: 19,
      attributionControl: false,
      dragging: editable,
      scrollWheelZoom: false,
      doubleClickZoom: editable,
      boxZoom: false,
      keyboard: editable,
    });
    map.current = instance;

    const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: OSM_CREDIT,
    });
    if (VWORLD_KEY) {
      const vworld = L.tileLayer(
        `https://api.vworld.kr/req/wmts/1.0.0/${VWORLD_KEY}/Base/{z}/{y}/{x}.png`,
        { maxZoom: 19, attribution: VWORLD_CREDIT },
      ).addTo(instance);
      let fallen = false;
      vworld.on('tileerror', () => {
        if (fallen) return;
        fallen = true;
        instance.removeLayer(vworld);
        osm.addTo(instance);
      });
    } else {
      osm.addTo(instance);
    }
    // 키가 있어도 OSM 출처는 늘 보인다(같은 글이라 OSM 타일로 바뀌어도 겹치지 않는다)
    const credit = L.control
      .attribution({ prefix: false, position: 'bottomright' })
      .addAttribution(OSM_CREDIT);
    credit.addTo(instance);

    instance.on('click', (event) => {
      if (callbacks.current.onPick) {
        const point: [number, number] = [
          round(event.latlng.lat),
          round(event.latlng.lng),
        ];
        picked.current = point;
        callbacks.current.onPick(...point);
      } else callbacks.current.onOpen?.();
    });

    const resize = new ResizeObserver(() => instance.invalidateSize());
    resize.observe(element);
    return () => {
      resize.disconnect();
      if (pending.current) window.clearTimeout(pending.current.timer);
      pending.current = null;
      instance.remove();
      map.current = null;
      marker.current = null;
    };
  }, [editable]);

  // 핀과 보는 곳을 좌표에 맞춘다
  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    if (lat === null || lng === null) {
      marker.current?.remove();
      marker.current = null;
      picked.current = null;
      instance.setView(KOREA, KOREA_ZOOM, { animate: false });
      return;
    }
    const at = picked.current;
    const fromUser = at !== null && at[0] === lat && at[1] === lng;
    if (!marker.current) {
      const pin = L.marker([lat, lng], {
        icon: PIN,
        draggable: editable,
        // 편집 지도의 핀만 Tab으로 포커스가 간다(방향키 이동은 아래 keydown)
        keyboard: editable,
        interactive: true,
        alt: label,
      }).addTo(instance);
      const commit = (next: [number, number]) => {
        picked.current = next;
        callbacks.current.onPick?.(...next);
      };
      const flush = () => {
        const wait = pending.current;
        if (!wait) return;
        window.clearTimeout(wait.timer);
        pending.current = null;
        commit(wait.at);
        setAnnounce(
          `핀을 옮겼어요. 위도 ${wait.at[0].toFixed(5)}, 경도 ${wait.at[1].toFixed(5)}`,
        );
      };
      const element = pin.getElement();
      if (editable && element) {
        element.setAttribute('aria-label', `${label} 핀`);
        element.setAttribute('aria-describedby', hintId);
        // 핀에 포커스가 있을 때만 핀이 움직이고, 지도 자체의 방향키 이동(Leaflet keyboard)으로는 번지지 않게 막는다
        element.addEventListener('keydown', (event) => {
          const dir = ARROWS[event.key];
          if (!dir || event.ctrlKey || event.metaKey || event.altKey) return;
          event.preventDefault();
          event.stopPropagation();
          const step = event.shiftKey ? KEY_STEP_BIG : KEY_STEP;
          const from = instance.latLngToContainerPoint(pin.getLatLng());
          const to = instance.containerPointToLatLng(
            L.point(from.x + dir[0] * step, from.y + dir[1] * step),
          );
          const next: [number, number] = [
            round(Math.max(-85, Math.min(85, to.lat))),
            round(((((to.lng + 180) % 360) + 360) % 360) - 180),
          ];
          pin.setLatLng(next);
          instance.panInside(next, { padding: [48, 56], animate: false });
          if (pending.current) window.clearTimeout(pending.current.timer);
          pending.current = {
            at: next,
            timer: window.setTimeout(flush, KEY_SETTLE),
          };
        });
        element.addEventListener('blur', flush);
      }
      pin.on('dragend', () => {
        if (pending.current) window.clearTimeout(pending.current.timer);
        pending.current = null;
        const point = pin.getLatLng();
        const next: [number, number] = [round(point.lat), round(point.lng)];
        picked.current = next;
        callbacks.current.onPick?.(...next);
      });
      pin.on('click', () => callbacks.current.onOpen?.());
      marker.current = pin;
    } else marker.current.setLatLng([lat, lng]);
    if (!fromUser) instance.setView([lat, lng], PIN_ZOOM, { animate: false });
  }, [lat, lng, editable, label, hintId]);

  return (
    <>
      <div
        ref={host}
        role="region"
        aria-label={label}
        style={{ height }}
        className="place-map relative z-0 w-full overflow-hidden rounded-lg border-[.5px] border-border bg-muted"
      />
      {editable && (
        <>
          <p id={hintId} className="sr-only">
            {PIN_HINT}
          </p>
          <div role="status" aria-live="polite" className="sr-only">
            {announce}
          </div>
        </>
      )}
    </>
  );
}
