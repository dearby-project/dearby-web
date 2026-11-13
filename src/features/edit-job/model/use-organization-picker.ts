import { useState } from 'react';
import {
  useOrganizationSearch,
  type OrganizationSearchItem,
} from '@/entities/organization';
import { useDebounced } from '@/shared/lib';

/** 입력이 멈춘 뒤 이만큼(ms) 지나야 검색한다 */
const SETTLE = 300;

/** 검색창과 새 조직 이름의 최대 길이(서버: 100자를 넘으면 400) */
export const ORGANIZATION_NAME_MAX = 100;

/** 같은 이름인지 비교하는 글: 앞뒤 공백 · 가운데 공백 한 칸 · 대소문자 · 조합형(서버가 미확인 조직 이름을 맞추는 규칙). 보내는 이름에는 쓰지 않는다 */
const normalized = (text: string) =>
  text.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();

/**
 * 조직 고르기(현직업 대화상자)의 검색 상태. 검색어는 입력이 멈춘 뒤 부르고(비면 부르지 않는다), 결과는 쪽을 이어 붙인다.
 * "이름으로 넣기"(목록에 없는 조직을 이름으로 더함)는 지금 검색어의 첫 쪽 결과가 온 뒤에만, 이름이 정확히 같은 결과가 없을 때만 보인다:
 * 결과에 있는 조직을 이름으로 또 더하면 미확인 조직이 중복으로 생긴다(docs/api/profile.md "현직업의 조직").
 * 입력이 멈추기 전이거나 첫 쪽이 오기 전이면 보이는 결과는 앞 검색어의 것이라 stale이다
 */
export function useOrganizationPicker() {
  const [query, setQuery] = useState('');
  const settled = useDebounced(query, SETTLE);
  const search = useOrganizationSearch(settled);
  const items: OrganizationSearchItem[] =
    search.data?.pages.flatMap((page) => page.items) ?? [];
  const name = query.trim();
  const current =
    name !== '' &&
    normalized(settled) === normalized(query) &&
    search.isSuccess;
  return {
    query,
    setQuery,
    /** 새로 더할 이름(앞뒤 공백만 지움) */
    name,
    items,
    stale: name !== '' && !current && !search.isError,
    /** 받아 둔 결과가 없는 채로 실패했다. 다음 쪽 실패는 moreFailed이고 받은 목록은 남는다 */
    failed: search.isError && !search.data,
    retry: () => void search.refetch(),
    canAdd:
      current &&
      !items.some((item) => normalized(item.name) === normalized(name)),
    hasNext: search.hasNextPage,
    loadingMore: search.isFetchingNextPage,
    moreFailed: search.isFetchNextPageError,
    loadMore: () => void search.fetchNextPage(),
  };
}
