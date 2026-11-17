import type { OrganizationSummary, Program } from '@/entities/program';

// 서버 조직 응답(docs/api/organization.md). 요약은 프로그램 응답의 `organization`과 같은 칸이다

/** 조직 한 건. ancestors는 상위 조직 사슬(최상위가 맨 앞, 마지막이 바로 위, 최상위 조직이면 빈 목록) */
export type Organization = OrganizationSummary & {
  logoInherited: boolean;
  ancestors: OrganizationSummary[];
  /** 팔로워 수(조직 한 건에만 붙는다). 팔로우 단추가 쓴다 */
  followerCount?: number;
  /** 내가 팔로우했는지. 서버 컴포넌트가 토큰 없이 받으면 null이라 화면이 로그인한 뒤 다시 받는다(entities/follow) */
  following?: boolean | null;
};

export type ActivityCounts = { open: number; upcoming: number; closed: number };

/** 조직에 바로 딸린 프로그램의 쪽. activityCounts는 쪽이 아니라 그 조직의 모든 프로그램의 합이다 */
export type OrganizationProgramsPage = {
  items: Program[];
  totalCount: number;
  activityCounts: ActivityCounts;
};

export type OrganizationChildrenPage = {
  items: OrganizationSummary[];
  totalCount: number;
};

/**
 * 이름 검색 결과의 조직(GET /v1/organizations?q=). ancestorNames는 최상위부터 바로 위 상위 조직까지의 이름이라 같은 이름의 학과를 가르고,
 * region은 지역(없으면 null), isBusinessGroup은 공정위 기업집단이다(화면이 "그룹"을 붙인다)
 */
export type OrganizationSearchItem = OrganizationSummary & {
  ancestorNames: string[];
  region: string | null;
  isBusinessGroup: boolean;
};

export type OrganizationSearchPage = {
  items: OrganizationSearchItem[];
  totalCount: number;
};

/**
 * 발견의 조직(GET /v1/discover/organizations): 모집 중이거나 모집 예정인 공개 활동이 있는 조직.
 * activityCount는 그런 활동의 수(화면의 "활동 n개"), programCount는 그 활동이 딸린 프로그램 수다
 */
export type DiscoverOrganization = OrganizationSearchItem & {
  activityCount: number;
  programCount: number;
};

export type DiscoverOrganizationsPage = {
  items: DiscoverOrganization[];
  totalCount: number;
};
