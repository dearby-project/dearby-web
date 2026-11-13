// 직급 분류 API(dearby-server docs/api/rank-category.md)의 모양. 직무 분류(job-category)와 같은 모양의 나란한 나무다

/** 나무의 노드. 맨 위 단계는 조직 종류 갈래(정부기관 · 회사 · 대학교 · 학교 · 동아리)다. name은 요청의 Accept-Language로 고른 글 하나 */
export type RankCategory = {
  id: string;
  name: string;
  names: { ko: string; en: string | null };
  position: number;
  /** 검색용 별칭(한국어 · 영어 섞인 한 목록) */
  aliases: string[];
  children: RankCategory[];
};

/**
 * 조직에서 쓸 직급(GET /v1/organizations/{id}/rank-categories). rankCategory는 쓸 직급의 뿌리 노드와 그 아래 분류 모두이고 쓸 것이 없으면 null이다.
 * source: SELF(이 조직에 붙임) · ANCESTOR(상위 조직에 붙임, sourceOrganization이 그 조직) · DEFAULT(조직 종류의 기본값) · null(쓸 것 없음)
 */
export type OrganizationRankCategories = {
  source: 'SELF' | 'ANCESTOR' | 'DEFAULT' | null;
  sourceOrganization: { id: string; name: string } | null;
  rankCategory: RankCategory | null;
};
