// 직무 분류 API(dearby-server docs/api/job-category.md)의 모양. 직급 분류(rank-category)와 같은 모양의 나란한 나무다

/** 나무의 노드. name은 요청의 Accept-Language로 고른 글 하나이고, 노드에는 부모 id가 없다(부모는 중첩으로 안다) */
export type JobCategory = {
  id: string;
  name: string;
  names: { ko: string; en: string | null };
  position: number;
  /** 검색용 별칭(한국어 · 영어 섞인 한 목록). 고르는 값이 아니라 찾기 위한 글이다 */
  aliases: string[];
  children: JobCategory[];
};
