// 프로필 API(dearby-server docs/api/profile.md)의 모양

/** 소셜 링크 종류. 응답에는 이 순서로 온다. github는 연결해서 넣고 나머지는 사용자가 입력한다 */
export type SocialLinkType =
  'github' | 'linkedin' | 'behance' | 'pinterest' | 'notion';

/** 사용자 이름만 오고 주소는 웹이 붙인다. Notion만 username 대신 페이지 주소(url)가 온다 */
export type SocialLink = {
  type: SocialLinkType;
  username: string | null;
  url: string | null;
};

export type ProfileLink = { url: string; title: string | null };

/** 교환 전 프로필에 보일지(새로 넣은 항목은 비공개로 시작한다) */
type Visibility = { public: boolean };

/** 다른 사람 프로필(GET /v1/profiles/{handle}). 핸들·이름과 주인이 공개로 켠 항목만 온다 */
export type PublicProfile = {
  handle: string;
  name: string;
  job: string | null;
  bio: string | null;
  socialLinks: SocialLink[];
  links: ProfileLink[];
};

/** 내 프로필(GET /v1/profiles/me). 모든 항목과 공개 여부, 가입 시각(프로필을 만든 시각) */
export type MyProfile = Omit<PublicProfile, 'socialLinks' | 'links'> & {
  jobPublic: boolean;
  bioPublic: boolean;
  socialLinks: (SocialLink & Visibility)[];
  links: (ProfileLink & Visibility)[];
  joinedAt: string;
};

/** 고치기(PATCH /v1/profiles/me) 본문. 보낸 칸만 바뀌고 socialLinks·links는 통째로 바뀐다 */
export type ProfilePatch = Partial<
  Pick<
    MyProfile,
    | 'handle'
    | 'name'
    | 'job'
    | 'jobPublic'
    | 'bio'
    | 'bioPublic'
    | 'socialLinks'
    | 'links'
  >
>;

/** 핸들을 쓸 수 없는 까닭(저장할 때 오류 응답의 code와 같은 값) */
export type HandleProblem =
  'HANDLE_INVALID' | 'HANDLE_RESERVED' | 'HANDLE_TAKEN';
