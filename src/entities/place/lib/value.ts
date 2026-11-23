import type { PlaceSearchItem, PlaceValue } from '../model/types';

/** 서버의 장소(활동 · 일정 · 트랙의 `place`)와 같은 칸. 받을 때는 일부가 빌 수 있다 */
export type StoredPlace = {
  name?: string | null;
  address?: string | null;
  short?: string | null;
  lat?: number | null;
  lng?: number | null;
};

/** 서버 한계(docs/api/activity.md "장소"): 이름 100자 · 주소 200자 · 짧은 꼴 30자 */
export const PLACE_NAME_MAX = 100;
export const PLACE_ADDRESS_MAX = 200;
export const PLACE_SHORT_MAX = 30;

export const emptyPlace: PlaceValue = {
  name: '',
  address: '',
  short: '',
  lat: null,
  lng: null,
};

/**
 * 받은 장소 → 폼 값. 옛 장소는 이름과 짧은 꼴이 같은 글이라(예전 폼이 한 칸을 둘 다에 넣었다) 짧은 꼴을 비워 둔다:
 * 이름을 고치면 짧은 꼴도 따라가고, 보낼 때 다시 이름에서 만든다
 */
export function placeValueOf(
  place: StoredPlace | null | undefined,
): PlaceValue {
  if (!place) return emptyPlace;
  let name = place.name ?? '';
  let short = place.short ?? '';
  // 짧은 꼴만 있는 장소("전국 5개 캠퍼스")는 그 글을 이름 칸에 보인다(칸이 비어 보이면 고칠 수도 지울 수도 없다)
  if (!name && !place.address && short) {
    name = short;
    short = '';
  }
  const located = place.lat != null && place.lng != null;
  return {
    name,
    address: place.address ?? '',
    short: short === name ? '' : short,
    lat: located ? (place.lat ?? null) : null,
    lng: located ? (place.lng ?? null) : null,
  };
}

/** 이름 · 주소 · 짧은 꼴 · 좌표가 모두 비었는지 */
export const isPlaceEmpty = (value: PlaceValue) =>
  !value.name.trim() &&
  !value.address.trim() &&
  !value.short.trim() &&
  value.lat === null;

/** 목록 · 행에 보일 한 줄: 이름, 없으면 주소, 없으면 짧은 꼴 */
export const placeSummary = (value: PlaceValue) =>
  value.name.trim() || value.address.trim() || value.short.trim();

/**
 * 폼 값 → 보낼 장소(칸이 모두 비면 null). 짧은 꼴은 고른 것, 없으면 이름의 앞 30자(옛 폼과 같다).
 * 주소만 적은 장소는 좌표 · 짧은 꼴을 서버가 저장할 때 채운다(정규화)
 */
export function placeBodyOf(value: PlaceValue): StoredPlace | null {
  if (isPlaceEmpty(value)) return null;
  const name = value.name.trim();
  const short = value.short.trim() || name.slice(0, PLACE_SHORT_MAX);
  return {
    name: name || null,
    address: value.address.trim() || null,
    short: short || null,
    lat: value.lat,
    lng: value.lng,
  };
}

/** 검색 결과를 골랐을 때: 주소 · 짧은 꼴 · 좌표를 채운다. 이름 칸이 비어 있을 때만 건물 이름을 넣는다(적은 이름은 덮지 않는다) */
export const pickPlace = (
  value: PlaceValue,
  item: PlaceSearchItem,
): PlaceValue => ({
  name: value.name.trim()
    ? value.name
    : (item.name ?? '').slice(0, PLACE_NAME_MAX),
  address: item.address.slice(0, PLACE_ADDRESS_MAX),
  short: (item.short ?? '').slice(0, PLACE_SHORT_MAX),
  lat: item.lat !== null && item.lng !== null ? item.lat : null,
  lng: item.lat !== null && item.lng !== null ? item.lng : null,
});

/** 폼 값이 같은지(저장하지 않은 변경이 있는지 볼 때) */
export const samePlace = (a: PlaceValue, b: PlaceValue) =>
  a.name === b.name &&
  a.address === b.address &&
  a.short === b.short &&
  a.lat === b.lat &&
  a.lng === b.lng;

/**
 * 지도 서비스의 웹 페이지 주소(좌표가 있을 때). 카카오맵 "URL로 지도 열기"(map.kakao.com/link/map/이름,위도,경도):
 * 키 · 로그인이 필요 없고 좌표와 이름으로 핀이 찍힌 지도를 열며, 모바일 브라우저에서는 카카오맵 앱으로 이어진다.
 * 이름의 쉼표는 주소의 구분자와 겹쳐 뺀다
 */
export function mapLinkOf(place: {
  name?: string | null;
  address?: string | null;
  lat: number;
  lng: number;
}) {
  const label = (place.name ?? place.address ?? '장소')
    .replace(/[,/?#%]/g, ' ')
    .trim();
  return `https://map.kakao.com/link/map/${encodeURIComponent(label || '장소')},${place.lat},${place.lng}`;
}
