'use client';

import { useQuery } from '@tanstack/react-query';
import { authorizedFetch, useSession } from '@/entities/session';
import type {
  PlaceDetails,
  PlaceFeatures,
  PlaceSearchItem,
  PlaceSearchResponse,
} from '../model/types';

/** 이 글자 수 미만이면 검색하지 않는다(서버: 앞뒤 공백을 지운 2~80자) */
export const PLACE_QUERY_MIN = 2;
export const PLACE_QUERY_MAX = 80;

/**
 * 장소 검색(GET /v1/places/search?q=). 로그인이 필요하고, 같은 검색어는 캐시를 쓴다. 결과는 검색어별로 들고 있어
 * 늦게 온 이전 검색어의 응답이 지금 결과를 덮지 않는다.
 * autocomplete면 입력이 멈출 때마다 부르는 자동완성이다(서버는 도로명주소만 부르고 Nominatim으로 넘어가지 않는다).
 * 429(분당 120회)와 502(모든 검색 제공자 실패)는 다시 시도해도 곧바로 풀리지 않아 자동으로 다시 부르지 않는다
 */
export function usePlaceSearch(
  query: string,
  { enabled = true, autocomplete = false } = {},
) {
  const userId = useSession((state) => state.user?.id ?? null);
  const q = query.trim();
  return useQuery({
    queryKey: ['places', 'search', userId, autocomplete ? 'auto' : 'full', q],
    queryFn: () =>
      authorizedFetch<PlaceSearchResponse>(
        `/v1/places/search?q=${encodeURIComponent(q)}&size=7&autocomplete=${autocomplete}`,
      ),
    enabled:
      enabled &&
      userId !== null &&
      q.length >= PLACE_QUERY_MIN &&
      q.length <= PLACE_QUERY_MAX,
    retry: false,
    staleTime: 5 * 60_000,
  });
}

/**
 * 이 서버에서 자동완성 · 상세주소를 쓸 수 있는지(키가 있는지). 한 번만 부른다.
 * 모르는 동안이나 실패하면 둘 다 없는 것으로 본다(Enter 검색 · 직접 적기는 늘 된다)
 */
export function usePlaceFeatures(): PlaceFeatures {
  const userId = useSession((state) => state.user?.id ?? null);
  const { data } = useQuery({
    queryKey: ['places', 'features', userId],
    queryFn: () => authorizedFetch<PlaceFeatures>('/v1/places/features'),
    enabled: userId !== null,
    staleTime: Infinity,
    retry: false,
  });
  return data ?? { autocomplete: false, details: false };
}

/** 고른 건물의 상세주소 후보(GET /v1/places/details). dong이 null이면 동 목록(동이 하나 이하면 층 · 호까지), 있으면 그 동의 층 · 호 */
export function usePlaceDetails(
  buildingId: string | null,
  dong: string | null,
  enabled = true,
) {
  const userId = useSession((state) => state.user?.id ?? null);
  return useQuery({
    queryKey: ['places', 'details', userId, buildingId, dong],
    queryFn: () =>
      authorizedFetch<PlaceDetails>(
        `/v1/places/details?buildingId=${encodeURIComponent(buildingId ?? '')}${
          dong !== null ? `&dong=${encodeURIComponent(dong)}` : ''
        }`,
      ),
    enabled: enabled && userId !== null && buildingId !== null,
    staleTime: 10 * 60_000,
    retry: false,
  });
}

/** 지도에서 찍은 점의 주소(GET /v1/places/reverse). 못 찾았거나 실패하면 null(핀만 두고 주소는 비워 둔다) */
export async function reversePlace(
  lat: number,
  lng: number,
): Promise<PlaceSearchItem | null> {
  try {
    const { item } = await authorizedFetch<{ item: PlaceSearchItem | null }>(
      `/v1/places/reverse?lat=${lat}&lng=${lng}`,
    );
    return item;
  } catch {
    return null;
  }
}
