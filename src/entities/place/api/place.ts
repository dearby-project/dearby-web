'use client';

import { useQuery } from '@tanstack/react-query';
import { authorizedFetch, useSession } from '@/entities/session';
import type { PlaceSearchItem, PlaceSearchResponse } from '../model/types';

/** 이 글자 수 미만이면 검색하지 않는다(서버: 앞뒤 공백을 지운 2~80자) */
export const PLACE_QUERY_MIN = 2;
export const PLACE_QUERY_MAX = 80;

/**
 * 장소 검색(GET /v1/places/search?q=). 로그인이 필요하고, 같은 검색어는 캐시를 쓴다.
 * 429(분당 30회)와 502(모든 검색 제공자 실패)는 다시 시도해도 곧바로 풀리지 않아 자동으로 다시 부르지 않는다
 */
export function usePlaceSearch(query: string, { enabled = true } = {}) {
  const userId = useSession((state) => state.user?.id ?? null);
  const q = query.trim();
  return useQuery({
    queryKey: ['places', 'search', userId, q],
    queryFn: () =>
      authorizedFetch<PlaceSearchResponse>(
        `/v1/places/search?q=${encodeURIComponent(q)}&size=7`,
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
