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
  organization: OrganizationSummary & { ancestors: OrganizationSummary[] };
  activityCounts: { open: number; upcoming: number; closed: number };
  latestActivityDate: string | null;
};
