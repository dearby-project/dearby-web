import type { ActivitySummary } from '@/entities/activity';
import type { OrganizationSummary } from '@/entities/program';

// 소속 인증 · 활동 등록 · 동아리 등록 요청(dearby-server docs/api/affiliation.md, 서버 #264)

/** 기관 이메일로 인증한 소속. 1년 뒤 expired가 되고 활동 등록에 쓰지 못한다(다시 인증하면 이어진다) */
export type Affiliation = {
  id: string;
  organization: OrganizationSummary & { ancestorNames?: string[] };
  /** 인증한 주소의 도메인(주소는 저장하지 않는다) */
  emailDomain: string;
  verifiedAt: string;
  expiresAt: string;
  expired: boolean;
};

/** 동아리의 소속: 그 동아리 프로그램의 참가 · 수료 기록마다 하나. 본인 기록이면 selfRecorded */
export type ClubAffiliation = {
  organization: OrganizationSummary;
  activity: ActivitySummary;
  selfRecorded: boolean;
};

/** GET /v1/affiliations/me */
export type MyAffiliations = {
  verified: Affiliation[];
  clubs: ClubAffiliation[];
};

/** 프로그램을 등록한 조직(GET /v1/programs/{id}/registration, 없으면 204) */
export type ProgramRegistration = {
  organization: OrganizationSummary;
  registeredAt: string;
};

export type ClubRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

/** 동아리 등록 요청(내 요청 목록의 항목). 승인되면 organizationId에 만든(또는 이미 있던) 동아리가 달린다 */
export type ClubRequest = {
  id: string;
  name: string;
  description: string | null;
  officialUrl: string;
  parentOrganizationId: string | null;
  status: ClubRequestStatus;
  organizationId: string | null;
  reason: string | null;
  createdAt: string;
  decidedAt: string | null;
};

/** POST /v1/club-requests 본문 */
export type ClubRequestInput = {
  name: string;
  description?: string;
  officialUrl: string;
  parentOrganizationId?: string;
};
