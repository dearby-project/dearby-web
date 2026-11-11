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

/** 다른 사람 프로필(GET /v1/profiles/{handle}). 핸들·이름과 주인이 공개로 켠 항목만 온다 */
export type PublicProfile = {
  handle: string;
  name: string;
  job: string | null;
  bio: string | null;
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
  jobPublic: boolean;
  bioPublic: boolean;
  socialLinks: (SocialLink & Visibility)[];
  links: (ProfileLink & Visibility)[];
  contacts: (Contact & Visibility)[];
  joinedAt: string;
};

/**
 * 고치기(PATCH /v1/profiles/me) 본문. 보낸 칸만 바뀌고 socialLinks·links·contacts는 통째로 바뀐다.
 * 사진은 imageUrl이 아니라 올린 업로드 id(imageUploadId)로 바꾸고 null이면 지운다
 */
export type ProfilePatch = Partial<
  Omit<MyProfile, 'joinedAt' | 'contacts' | 'imageUrl'> & {
    contacts: (Omit<Contact, 'externalId' | 'verified'> & Visibility)[];
    imageUploadId: string | null;
  }
>;

/** 핸들을 쓸 수 없는 까닭(저장할 때 오류 응답의 code와 같은 값) */
export type HandleProblem =
  'HANDLE_INVALID' | 'HANDLE_RESERVED' | 'HANDLE_TAKEN';
