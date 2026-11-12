import { useMemo, useState } from 'react';
import { searchRows, treeRows, type CategoryNode } from '../lib/category-tree';

/**
 * 직무 · 직급 고르기의 검색 상태. 검색어가 없으면 나무 전체를 들여쓰기 목록으로, 있으면 이름 · 별칭에 맞는 노드를 평평한 목록으로 낸다
 */
export function useCategoryPicker(nodes: CategoryNode[] | undefined) {
  const [query, setQuery] = useState('');
  const searching = query.trim() !== '';
  const rows = useMemo(
    () =>
      !nodes ? [] : searching ? searchRows(nodes, query) : treeRows(nodes),
    [nodes, query, searching],
  );
  return { query, setQuery, rows, searching };
}
