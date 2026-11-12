import { useState } from 'react';
import {
  useOrganizationRankCategories,
  useRankCategories,
  type RankCategory,
} from '@/entities/rank-category';
import { useCategoryPicker } from './use-category-picker';

/**
 * 직급 고르기의 데이터와 보기 상태. 조직을 목록에서 골랐으면(id 있음) 그 조직에서 쓸 직급을 먼저 펼치고(좁힌 보기, 출처 문구 한 줄),
 * "다른 직급 찾기"를 누르면 전체 나무로 간다. 조직을 이름으로 새로 더하는 중이거나 쓸 직급이 없거나(rankCategory null) 조회가 실패하면 막지 않고 전체 나무다.
 * 좁힌 보기는 뿌리 노드의 자손을 보인다(뿌리 자신은 출처 문구 자리). 자손이 없는 잎 하나만 붙였으면 그 잎이 고를 수 있는 줄이다.
 * 전체 나무는 맨 위 갈래가 소제목이고 그 아래 직급을 고른다
 */
export function useRankPicker(organizationId: string | null) {
  const scoped = useOrganizationRankCategories(organizationId);
  const [showAll, setShowAll] = useState(false);
  const root = scoped.data?.rankCategory ?? null;
  const narrowed = root !== null && !showAll && !scoped.isError;
  // 조직별 조회가 끝나기 전(또는 조직이 있고 아직 모를 때)에는 전체 나무를 받지 않는다
  const waiting = organizationId !== null && scoped.isPending;
  const all = useRankCategories({ enabled: !narrowed && !waiting });
  const nodes: RankCategory[] | undefined = narrowed
    ? root.children.length > 0
      ? root.children
      : [root]
    : all.data;
  const picker = useCategoryPicker(nodes, !narrowed);
  return {
    ...picker,
    narrowed,
    /** 좁힌 보기 맨 위 출처 문구 */
    source:
      narrowed && scoped.data
        ? scoped.data.source === 'DEFAULT'
          ? `${root.name} 직급`
          : `${scoped.data.sourceOrganization?.name ?? ''}에서 쓰는 직급`
        : null,
    showAll: () => setShowAll(true),
    loading: narrowed ? false : waiting || all.isPending,
    failed: !narrowed && all.isError,
    retry: () => void all.refetch(),
  };
}
