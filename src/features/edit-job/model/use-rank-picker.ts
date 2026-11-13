import { useMemo, useState } from 'react';
import {
  useOrganizationRankCategories,
  useRankCategories,
  type RankCategory,
} from '@/entities/rank-category';
import {
  searchRows,
  treeRows,
  type CategoryNode,
  type CategoryRow,
} from '../lib/category-tree';

/** 직급 고르기 목록의 한 묶음. own은 고른 조직에서 쓸 직급 묶음(제목이 출처), lead는 이 묶음 앞에 붙는 제목("다른 직급") */
export type RankSection = {
  key: string;
  heading: string;
  own?: boolean;
  lead?: string;
  rows: CategoryRow[];
};

/** 노드와 그 자손의 id */
const idsOf = (node: RankCategory): string[] => [
  node.id,
  ...node.children.flatMap(idsOf),
];

/** nodes에서 ids에 든 노드(와 그 자손)를 뺀 나무. "다른 직급"에 쓸 직급 묶음의 줄이 겹쳐 나오지 않게 한다 */
const without = (nodes: RankCategory[], ids: Set<string>): RankCategory[] =>
  nodes
    .filter((node) => !ids.has(node.id))
    .map((node) => ({ ...node, children: without(node.children, ids) }));

/** 묶음의 직급 노드: 자식이 있으면 자식들(뿌리 자신은 묶음 제목 자리), 자식 없는 잎 하나면 그 잎 */
const nodesOf = (node: RankCategory): CategoryNode[] =>
  node.children.length > 0 ? node.children : [node];

/**
 * 직급 고르기(시안 웹 직급 대화상자)의 데이터와 검색 상태: 위 검색 칸, 아래 묶음들.
 * 조직을 목록에서 골랐고 그 조직에서 쓸 직급이 있으면(rankCategory) 맨 위 묶음이 "{조직}에서 쓰는 직급"(SELF · ANCESTOR) 또는 "{갈래} 직급"(DEFAULT)이고,
 * 그 아래 "다른 직급" 제목 뒤에 갈래마다 묶음이다(쓸 직급 묶음에 나온 노드는 뺀다: 쓸 직급이 갈래 전체면 그 갈래가 통째로 빠지고, 갈래의 일부면 나머지 직급이 남는다). 조직을 이름으로 더하는 중이거나 쓸 직급이 없거나 그 조회가 실패하면
 * 막지 않고 모든 갈래가 묶음이다. 검색은 받은 나무 안에서 이름 · 별칭이고 맞는 줄이 없는 묶음은 감춘다
 */
export function useRankPicker(organizationId: string | null) {
  const scoped = useOrganizationRankCategories(organizationId);
  const all = useRankCategories();
  const [query, setQuery] = useState('');
  const searching = query.trim() !== '';
  const root = scoped.data?.rankCategory ?? null;
  const source = scoped.data?.source;
  const sourceName = scoped.data?.sourceOrganization?.name;
  const sections = useMemo(() => {
    const rowsOf = (nodes: CategoryNode[]) =>
      searching ? searchRows(nodes, query) : treeRows(nodes);
    const tops = all.data ?? [];
    const shown = new Set(root ? idsOf(root) : []);
    const list: RankSection[] = [];
    if (root)
      list.push({
        key: `used-${root.id}`,
        own: true,
        heading:
          source === 'DEFAULT'
            ? `${root.name} 직급`
            : `${sourceName}에서 쓰는 직급`,
        rows: rowsOf(nodesOf(root)),
      });
    without(tops, shown).forEach((top) =>
      list.push({
        key: top.id,
        heading: top.name,
        lead: root && list.length === 1 ? '다른 직급' : undefined,
        rows: rowsOf(nodesOf(top)),
      }),
    );
    return list.filter((section) => section.rows.length > 0);
  }, [all.data, root, source, sourceName, query, searching]);
  return {
    query,
    setQuery,
    sections,
    loading: all.isPending || (organizationId !== null && scoped.isPending),
    failed: all.isError,
    retry: () => void all.refetch(),
  };
}
