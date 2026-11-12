// 분류 나무(직무 · 직급)를 고르기 목록의 행으로 바꾼다. 서버에 검색 API가 없어 받은 나무 안에서 이름 · 별칭으로 거른다
// (docs/api/job-category.md "별칭과 검색"). 두 분류가 같은 모양이라 같은 함수를 쓴다

/** 나무의 노드(직무 분류 · 직급 분류 공통). name은 고른 언어의 글 하나, names는 모든 언어의 글 */
export type CategoryNode = {
  id: string;
  name: string;
  names: { ko: string; en: string | null };
  aliases: string[];
  children: CategoryNode[];
};

/** 목록의 한 줄. depth는 맨 위 단계가 0, path는 조상 이름(맨 위부터 바로 위까지) */
export type CategoryRow = {
  id: string;
  name: string;
  depth: number;
  path: string[];
  /** 아래 분류가 있다(직군 · 갈래처럼 묶음 이름) */
  parent: boolean;
  /** 고를 수 있는 줄인지. 아니면 소제목으로만 그린다 */
  selectable: boolean;
};

type Entry = { row: CategoryRow; node: CategoryNode };

/**
 * 나무 전체를 위에서 아래로 펼친다. 접기 · 펼치기는 없다(노드 약 80개). 어느 깊이든 고른다.
 * topHeading이면 맨 위 노드 중 아래 분류가 있는 것(직급의 갈래)은 소제목으로만 쓰고, 아래가 없는 잎이면 고른다
 */
function entries(
  nodes: CategoryNode[],
  topHeading: boolean,
  depth = 0,
  path: string[] = [],
): Entry[] {
  return nodes.flatMap((node) => {
    const parent = node.children.length > 0;
    return [
      {
        row: {
          id: node.id,
          name: node.name,
          depth,
          path,
          parent,
          selectable: !(topHeading && depth === 0 && parent),
        },
        node,
      },
      ...entries(node.children, topHeading, depth + 1, [...path, node.name]),
    ];
  });
}

/** 나무 전체의 행 */
export const treeRows = (nodes: CategoryNode[], topHeading = false) =>
  entries(nodes, topHeading).map((entry) => entry.row);

const normalize = (text: string) => text.trim().toLowerCase();

/**
 * 이름(한국어 · 영어)과 별칭에 검색어가 들어 있는 노드를 평평한 목록으로(나무 차례). 부제로 쓸 조상 이름은 path에 담긴다.
 * 소제목으로만 쓰는 노드는 목록에 넣지 않는다. 검색어가 비면 빈 목록이다
 */
export function searchRows(
  nodes: CategoryNode[],
  query: string,
  topHeading = false,
) {
  const needle = normalize(query);
  if (!needle) return [];
  return entries(nodes, topHeading)
    .filter(
      ({ row, node }) =>
        row.selectable &&
        [node.name, node.names.ko, node.names.en ?? '', ...node.aliases].some(
          (text) => normalize(text).includes(needle),
        ),
    )
    .map((entry) => entry.row);
}
