import type { OrganizationSummary } from '@/entities/program';

// 프로필 API(dearby-server docs/api/profile.md)의 모양

/** 소셜 링크 종류. 응답에는 이 순서로 온다. github는 연결해서 넣고 나머지는 사용자가 입력한다 */
export type SocialLinkType =
  | 'github'
  | 'linkedin'
  | 'behance'
  | 'pinterest'
  | 'threads'
  | 'tiktok'
  | 'facebook'
  | 'x'
  | 'notion';

/** 사용자 이름만 오고 주소는 웹이 붙인다. Notion만 username 대신 페이지 주소(url)가 온다 */
export type SocialLink = {
  type: SocialLinkType;
  username: string | null;
  url: string | null;
};

export type ProfileLink = { url: string; title: string | null };

/** 연락처 종류. 응답에는 이 순서로 온다. discord는 연결한 디스코드 계정에서 가져오고 나머지는 사용자가 입력한다 */
export type ContactType =
  'email' | 'phone' | 'instagram' | 'discord' | 'line' | 'whatsapp';

/**
 * 이메일 주소·전화번호(받은 그대로)·Instagram 사용자 이름·디스코드 사용자 이름·LINE ID(서버가 소문자로 저장)·WhatsApp 번호(국제 형식 숫자만).
 * externalId는 디스코드 사용자 id(숫자 문자열, 프로필 주소에 쓴다)이고 입력 종류는 null이다.
 * verified는 이메일만 인증한 주소인지(true · false)이고 다른 종류는 null이다(서버 이메일 인증 API). 둘 다 고치기 본문에는 넣지 않는다
 */
export type Contact = {
  type: ContactType;
  value: string;
  externalId: string | null;
  verified: boolean | null;
};

/** 교환 전 프로필에 보일지(새로 넣은 항목은 비공개로 시작한다) */
type Visibility = { public: boolean };

/** 지금 상태. 응답에서는 비어 있으면 null */
export type EmploymentStatus =
  'EMPLOYED' | 'STUDENT' | 'FREELANCE' | 'UNEMPLOYED';

/** 고른 분류(직무 · 직급)의 이름과 조상 사슬(맨 위부터 바로 위 부모까지). 이름은 요청의 Accept-Language로 고른 글 하나다 */
export type CategoryRef = {
  id: string;
  name: string;
  ancestors: { id: string; name: string }[];
};

/** 현직업의 조직: 프로그램 응답의 조직 요약에 상위 조직 사슬과 확인 여부를 더한 것. 미확인 조직(verified false)은 조직 화면이 없다 */
export type JobOrganization = OrganizationSummary & {
  ancestors: OrganizationSummary[];
  verified: boolean;
};

/** 현직업 하나(조직 · 직무 · 직급). 직무와 직급은 없을 수 있다 */
export type CurrentJob = {
  organization: JobOrganization;
  job: CategoryRef | null;
  rank: CategoryRef | null;
};

/** 현직업 하나를 보내는 모양. 조직은 목록에서 고른 organizationId이거나 목록에 없어 새로 더하는 organizationName 가운데 하나만 */
export type CurrentJobInput = {
  organizationId?: string;
  organizationName?: string;
  jobId?: string;
  rankId?: string;
};

/** 다른 사람 프로필(GET /v1/profiles/{handle}). 핸들·이름과 주인이 공개로 켠 항목만 온다 */
export type PublicProfile = {
  handle: string;
  name: string;
  bio: string | null;
  /** 지금 상태 · 현직업 · 희망 직무 · 구직 중은 jobPublic 하나로 함께 공개된다. 공개가 아니면 null · 빈 목록 · false가 온다 */
  employmentStatus: EmploymentStatus | null;
  currentJobs: CurrentJob[];
  desiredJobs: CategoryRef[];
  /** 구직 중. 지금 상태와 따로 켜는 불리언이고 재직 + 구직 중이 "이직 중"이다. 서버가 이 칸을 주기 전 응답에는 없으니 false로 읽는다(=== true) */
  jobSeeking?: boolean;
  socialLinks: SocialLink[];
  links: ProfileLink[];
  contacts: Contact[];
  /** 프로필 사진의 공개 주소(늘 공개). 없거나 서버에 공개 주소 설정이 없으면 null */
  imageUrl: string | null;
};

/** 내 프로필(GET /v1/profiles/me). 모든 항목과 공개 여부, 가입 시각(프로필을 만든 시각) */
export type MyProfile = Omit<
  PublicProfile,
  'socialLinks' | 'links' | 'contacts'
> & {
  /** 실명(1~30자, 한 줄). 본인만 보고 명함에 담았을 때만 받은 사람에게 보인다. 없으면 null. 서버가 이 칸을 주기 전 응답에는 없다 */
  realName?: string | null;
  jobPublic: boolean;
  bioPublic: boolean;
  socialLinks: (SocialLink & Visibility)[];
  links: (ProfileLink & Visibility)[];
  contacts: (Contact & Visibility)[];
  joinedAt: string;
};

/**
 * 고치기(PATCH /v1/profiles/me) 본문. 보낸 칸만 바뀌고 socialLinks·links·contacts·currentJobs·desiredJobIds는 통째로 바뀐다
 * (currentJobs에서 rankId를 빼면 그 현직업의 직급이 지워진다). 사진은 imageUrl이 아니라 올린 업로드 id(imageUploadId)로 바꾸고 null이면 지운다
 */
export type ProfilePatch = Partial<
  Omit<
    MyProfile,
    'joinedAt' | 'contacts' | 'imageUrl' | 'currentJobs' | 'desiredJobs'
  > & {
    contacts: (Omit<Contact, 'externalId' | 'verified'> & Visibility)[];
    imageUploadId: string | null;
    currentJobs: CurrentJobInput[];
    desiredJobIds: string[];
  }
>;

/** 핸들을 쓸 수 없는 까닭(저장할 때 오류 응답의 code와 같은 값) */
export type HandleProblem =
  'HANDLE_INVALID' | 'HANDLE_RESERVED' | 'HANDLE_TAKEN';
