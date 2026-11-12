import { useMemo, useState } from 'react';
import { searchRows, treeRows, type CategoryNode } from '../lib/category-tree';

/**
 * 직무 · 직급 고르기의 검색 상태. 검색어가 없으면 나무 전체를 들여쓰기 목록으로, 있으면 이름 · 별칭에 맞는 노드를 평평한 목록으로 낸다.
 * topHeading은 맨 위 노드 중 아래 분류가 있는 것(직급의 갈래)을 소제목으로만 쓴다
 */
export function useCategoryPicker(
  nodes: CategoryNode[] | undefined,
  topHeading = false,
) {
  const [query, setQuery] = useState('');
  const searching = query.trim() !== '';
  const rows = useMemo(
    () =>
      !nodes
        ? []
        : searching
          ? searchRows(nodes, query, topHeading)
          : treeRows(nodes, topHeading),
    [nodes, query, searching, topHeading],
  );
  return { query, setQuery, rows, searching };
}
