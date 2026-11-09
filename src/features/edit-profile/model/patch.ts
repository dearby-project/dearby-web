import {
  ENTERED_CONTACTS,
  type MyProfile,
  type ProfileLink,
  type ProfilePatch,
  type SocialLinkType,
} from '@/entities/profile';

/** 입력 한 칸의 값과 공개 여부 */
export type Entry = { value: string; public: boolean };

/** 사용자가 입력하는 소셜 링크 종류(github는 연결해서 넣는다) */
export type EnteredSocialLink = Exclude<SocialLinkType, 'github'>;
/** 사용자가 입력하는 연락처 종류(디스코드는 연결해서 들어온다) */
export type EnteredContact = (typeof ENTERED_CONTACTS)[number];

// 고치기는 소셜 링크 · 연락처 · 링크를 배열 통째로 바꾼다. 아래 함수는 저장된 내 프로필에 바꿀 것만 얹어 그 배열 하나의 본문을 만든다.
// 바꾸지 않은 항목은 지금 공개 여부와 함께 그대로 보내고, 웹이 아직 모르는 종류도 지우지 않게 남긴다.
// 연결해서 넣는 github(소셜 링크)와 디스코드(연락처)는 보내면 400이라 늘 뺀다

/** 소셜 링크 배열 본문. changes의 종류는 그 값으로 바꾸고, null이거나 값이 비면 뺀다. Notion만 주소(url)를 넣는다 */
export function withSocialLinks(
  profile: MyProfile,
  changes: Partial<Record<EnteredSocialLink, Entry | null>>,
): ProfilePatch {
  const kept = profile.socialLinks.filter(
    (link) => link.type !== 'github' && !(link.type in changes),
  );
  const changed = Object.entries(changes).flatMap(([type, entry]) => {
    const value = entry?.value.trim();
    if (!entry || !value) return [];
    const notion = type === 'notion';
    return [
      {
        type: type as EnteredSocialLink,
        username: notion ? null : value,
        url: notion ? value : null,
        public: entry.public,
      },
    ];
  });
  return { socialLinks: [...kept, ...changed] };
}

/** 연락처 배열 본문(이메일 · 전화 · Instagram). changes의 종류는 그 값으로 바꾸고, null이거나 값이 비면 뺀다 */
export function withContacts(
  profile: MyProfile,
  changes: Partial<Record<EnteredContact, Entry | null>>,
): ProfilePatch {
  const kept = profile.contacts
    .filter(
      (contact) => contact.type !== 'discord' && !(contact.type in changes),
    )
    .map(({ type, value, public: isPublic }) => ({
      type,
      value,
      public: isPublic,
    }));
  const changed = Object.entries(changes).flatMap(([type, entry]) => {
    const value = entry?.value.trim();
    return entry && value
      ? [{ type: type as EnteredContact, value, public: entry.public }]
      : [];
  });
  return { contacts: [...kept, ...changed] };
}

/** 저장된 입력 종류 소셜 링크 · Instagram의 공개 여부만 바꾼 본문(줄의 공개 스위치). 보내는 순간의 값을 그대로 둔다 */
export function withSocialPublic(
  profile: MyProfile,
  kind: EnteredSocialLink | 'instagram',
  isPublic: boolean,
): ProfilePatch {
  if (kind === 'instagram') {
    const saved = profile.contacts.find((contact) => contact.type === kind);
    return withContacts(
      profile,
      saved ? { instagram: { value: saved.value, public: isPublic } } : {},
    );
  }
  const saved = profile.socialLinks.find((link) => link.type === kind);
  const value = (kind === 'notion' ? saved?.url : saved?.username) ?? '';
  return withSocialLinks(
    profile,
    saved ? { [kind]: { value, public: isPublic } } : {},
  );
}

/** 링크 하나(넣는 값) */
export type LinkEntry = ProfileLink & { public: boolean };

/** 시안은 notion.so/…처럼 스킴 없이 보여 주지만 서버는 스킴을 붙여 주지 않아 https://를 붙여 보낸다 */
export const withScheme = (url: string) =>
  !url || /^[a-z][a-z\d+.-]*:\/\//i.test(url) ? url : `https://${url}`;

/** 링크 배열 본문. index번째를 next로 바꾸거나(null이면 뺀다), index가 null이면 끝에 더한다 */
export function withLink(
  profile: MyProfile,
  index: number | null,
  next: LinkEntry | null,
): ProfilePatch {
  const entry = next && {
    url: withScheme(next.url.trim()),
    title: next.title?.trim() || null,
    public: next.public,
  };
  const links =
    index === null
      ? [...profile.links, ...(entry ? [entry] : [])]
      : profile.links.flatMap((link, i) =>
          i !== index ? [link] : entry ? [entry] : [],
        );
  return { links };
}
