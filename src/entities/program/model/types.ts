// 서버 프로그램 응답(docs/api/program.md): 활동 응답 안의 `program`도 같은 모양이다

/** 서버가 주는 종류. 늘 수 있어 모르는 값이 와도 멈추지 않아야 한다 */
export type ProgramKind =
  | 'BOOTCAMP'
  | 'CLUB'
  | 'CONTEST'
  | 'HACKATHON'
  | 'STUDY'
  | 'OTHER'
  | 'CONFERENCE'
  | 'MEETUP'
  | 'LECTURE'
  | 'WORKSHOP';

/** 커버 · 로고. 크기는 올리는 쪽이 잰 값이다 */
export type ProgramImage = { url: string; width: number; height: number };

/** 조직 요약. logoUrl은 보여 줄 로고(없으면 상위 조직의 것)다 */
export type OrganizationSummary = {
  id: string;
  name: string;
  logoUrl: string | null;
  brandColor: string | null;
  initial: string;
  /** 썸네일 칸(docs/api/organization.md "썸네일"). 종류 아이콘은 디자인 시스템에 생기면 그린다(design-system#98) */
  kind: string | null;
  homepageDomain: string | null;
  /** 서버가 홈페이지에서 받은 정사각 아이콘(없으면 가까운 상위 조직의 것) */
  autoIconUrl: string | null;
};

/**
 * 여는 쪽(docs/api/program.md "여는 쪽(host)"): 조직이거나 연 사람. 조직 줄 · 썸네일은 이것으로 그린다.
 * 연 사람이 탈퇴했으면 null이다. 모르는 type은 조직처럼 다룬다
 */
export type ProgramHost = {
  type: 'ORGANIZATION' | 'USER';
  id: string | null;
  name: string;
  logoUrl: string | null;
  brandColor: string | null;
  initial: string;
  handle: string | null;
};

export type Program = {
  id: string;
  name: string;
  kind: ProgramKind;
  mode: 'PROGRAM' | 'EVENT';
  description: string | null;
  brandColor: string | null;
  cover: ProgramImage | null;
  logo: ProgramImage | null;
  websiteUrl: string | null;
  tags: { id: string; name: string }[];
  /** 사용자가 연 프로그램은 null. 상위 조직 사슬이 필요한 곳에만 쓴다 */
  organization:
    (OrganizationSummary & { ancestors: OrganizationSummary[] }) | null;
  activityCounts: { open: number; upcoming: number; closed: number };
  latestActivityDate: string | null;
  host: ProgramHost | null;
  /** PUBLIC은 발견에 나오고 LINK_ONLY는 링크로만 열린다 */
  visibility: 'PUBLIC' | 'LINK_ONLY';
  hiddenAt: string | null;
  recommendedFor: string[];
  goodToKnow: string[];
  takeaways: string[];
  /** 팔로워 수(프로그램 한 건 응답에만 붙고 목록 · 활동 안의 프로그램에는 없다) */
  followerCount?: number;
  /** 내가 팔로우했는지. 비로그인 · 서버 컴포넌트(토큰 없음)는 null이라 화면이 로그인한 뒤 다시 받는다(entities/follow) */
  following?: boolean | null;
};

/** 커버 · 로고 요청: 받은 이미지 그대로(바꾸지 않음)이거나 새로 올린 업로드 id(docs/api/program.md "이미지") */
export type ProgramImageInput =
  ProgramImage | { uploadId: string; width: number; height: number };

/** 만들기 · 고치기 본문. 사용자가 여는 프로그램은 organizationId를 보내지 않는다. 고치기는 전체 바꾸기라 모든 칸을 싣는다 */
export type ProgramBody = {
  /** 고치기에서 받은 값 그대로(조직 프로그램은 그 조직, 사용자 프로그램은 null). 만들기는 빼서 사용자가 여는 프로그램이 된다 */
  organizationId?: string | null;
  name: string;
  kind: ProgramKind;
  description: string | null;
  cover: ProgramImageInput | null;
  logo: ProgramImage | null;
  brandColor: string | null;
  websiteUrl: string | null;
  tagIds: string[];
  visibility: Program['visibility'];
  recommendedFor: string[];
  goodToKnow: string[];
  takeaways: string[];
};

/** 내 권한(docs/api/role.md "내 권한"). 키는 늘 수 있어 쓸 것만 본다 */
export type Permissions = { permissions: string[]; founder: boolean };
