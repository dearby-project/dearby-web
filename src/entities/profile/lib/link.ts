import type {
  IconName,
  SocialLink as SocialLinkItem,
} from '@dearby/design-system';
import type {
  Contact,
  ProfileLink,
  SocialLink,
  SocialLinkType,
} from '../model/types';
import {
  contactHref,
  contactLabel,
  INSTAGRAM_PREFIX,
  LINE_PREFIX,
} from './contact';

// 소셜 링크 종류마다 이름, 웹이 붙이는 주소 앞부분(서버 docs/api/profile.md "소셜 링크"), 링크 아이콘 줄의 로고와 말풍선.
// 로고는 모두 디자인 시스템 서비스 로고(SNS 버튼이라 흑백 기본)다. X · Instagram · Threads · Facebook · TikTok · Notion · Behance는
// 디자인 시스템 #49 · #51(simple-icons 무료 SVG, 사용자 결정). 링크 아이콘(↗)은 사용자가 직접 넣은 링크에만 남는다.
// Notion은 받은 페이지 주소를 그대로 쓴다. Facebook은 사용자 이름이 없으면 숫자 사용자 ID가 온다(같은 주소 꼴).
// Threads · TikTok은 주소의 사용자 이름 앞에 @가 붙는다(저장한 값에는 없다). Pinterest 말풍선은 Pinterest 지침의 행동 유도 문구다
const SOCIAL_LINKS: Record<
  SocialLinkType,
  { label: string; base?: string; icon: IconName; tooltip?: string }
> = {
  github: { label: 'GitHub', base: 'https://github.com/', icon: 'github' },
  linkedin: {
    label: 'LinkedIn',
    base: 'https://www.linkedin.com/in/',
    icon: 'linkedin',
  },
  behance: {
    label: 'Behance',
    base: 'https://www.behance.net/',
    icon: 'behance',
  },
  pinterest: {
    label: 'Pinterest',
    base: 'https://www.pinterest.com/',
    icon: 'pinterest',
    tooltip: 'Pinterest에서 보기',
  },
  threads: {
    label: 'Threads',
    base: 'https://www.threads.com/@',
    icon: 'threads',
  },
  tiktok: { label: 'TikTok', base: 'https://www.tiktok.com/@', icon: 'tiktok' },
  facebook: {
    label: 'Facebook',
    base: 'https://www.facebook.com/',
    icon: 'facebook',
  },
  x: { label: 'X', base: 'https://x.com/', icon: 'x' },
  notion: { label: 'Notion', icon: 'notion' },
};

/** 사용자가 입력하는 종류(github는 연결해서 넣는다) */
export const ENTERED_SOCIAL_LINKS = [
  'linkedin',
  'behance',
  'pinterest',
  'threads',
  'tiktok',
  'facebook',
  'x',
  'notion',
] as const satisfies SocialLinkType[];

export const socialLinkLabel = (type: SocialLinkType) =>
  SOCIAL_LINKS[type].label;

/** 입력 칸 앞에 보이는 주소 앞부분(linkedin.com/in/, threads.com/@). Notion은 없다 */
export const socialLinkPrefix = (type: SocialLinkType) =>
  SOCIAL_LINKS[type].base?.replace(/^https:\/\/(www\.)?/, '');

// 붙여 넣은 주소에서 사용자 이름을 꺼낼 때 입력 칸 앞부분과 함께 받는 옛 주소(넘겨주는 주소)
const OLD_PREFIXES: Record<string, string> = {
  'threads.com/@': 'threads.net/@',
  'x.com/': 'twitter.com/',
  // LINE이 ID 공유로 주는 주소는 /R/ 없이 온다
  'line.me/R/ti/p/~': 'line.me/ti/p/~',
};

/**
 * 입력 칸 앞부분(prefix)의 주소를 통째로 붙여 넣으면 사용자 이름만 남긴다(서버는 주소를 받지 않는다).
 * 스킴 · www · m · mobile, 쿼리 · 조각, 끝 /, 앞 @를 떼고 앞부분 뒤가 한 칸일 때만 꺼낸다.
 * 공유 링크처럼 다른 꼴은 그대로 두어 서버가 알린다. Facebook은 profile.php?id=숫자의 숫자를 꺼낸다
 */
export function usernameFromUrl(value: string, prefix: string) {
  const [, path = '', query = ''] =
    /^(?:https?:\/\/)?(?:www\.|m\.|mobile\.)?([^?#]*)\??([^#]*)/i.exec(
      value.trim(),
    ) ?? [];
  const address = path.toLowerCase();
  if (prefix === 'facebook.com/' && address === 'facebook.com/profile.php')
    return new URLSearchParams(query).get('id') || value;
  // 주소는 소문자로 비교한다(LINE 앞부분의 /R/ 같은 대문자 때문에 앞부분도 소문자로)
  const start = [prefix, OLD_PREFIXES[prefix]].find(
    (candidate) => candidate && address.startsWith(candidate.toLowerCase()),
  );
  const name = start
    ? path.slice(start.length).replace(/\/$/, '').replace(/^@/, '')
    : '';
  if (!name || name.includes('/')) return value;
  // 라틴 외 글자가 든 LinkedIn 이름은 주소에서 퍼센트 인코딩돼 있다(서버는 인코딩된 값을 받지 않는다)
  try {
    return decodeURIComponent(name);
  } catch {
    return name;
  }
}

/** 링크 아이콘 줄의 한 칸. 라틴 외 글자가 든 LinkedIn 이름도 있어 사용자 이름은 인코딩해 붙인다 */
function socialLinkItem({ type, username, url }: SocialLink): SocialLinkItem {
  const { label, base, icon, tooltip = label } = SOCIAL_LINKS[type];
  return {
    icon,
    href: base ? base + encodeURIComponent(username ?? '') : (url ?? ''),
    label: tooltip,
  };
}

/**
 * 로고 아이콘으로 보이는 종류: 소셜 링크 종류와 프로필로 잇는 연락처(Instagram · 디스코드 · LINE · WhatsApp, #51 사용자 결정 "둘 다 아이콘으로").
 * API의 자리(소셜 링크 · 연락처 배열)와 화면의 묶음은 따로다(아래 KIND_GROUPS)
 */
export type SocialKind = SocialLinkType | LogoContact;

/** 로고로 보이는 연락처 종류(API의 연락처 배열에 있다) */
type LogoContact = 'instagram' | 'discord' | 'line' | 'whatsapp';

// 연락처 종류의 로고(SNS 버튼이라 흑백 기본). 디스코드는 공식 심볼, Instagram은 디자인 시스템 #51, LINE · WhatsApp은 디자인 시스템 cc43e9c
const CONTACT_LOGOS: Record<LogoContact, IconName> = {
  instagram: 'instagram',
  discord: 'discord',
  line: 'line',
  whatsapp: 'whatsapp',
};

const isLogoContact = (kind: string): kind is LogoContact =>
  Object.hasOwn(CONTACT_LOGOS, kind);

/** 프로필 보기의 아이콘 줄과 프로필 수정의 묶음(#97 사용자 결정) */
export type KindGroup = 'contact' | 'sns';

// 묶음의 이름과 화면에 놓이는 순서
const GROUP_LABELS: Record<KindGroup, string> = {
  contact: '연락처',
  sns: 'SNS',
};

export const kindGroupLabel = (group: KindGroup) => GROUP_LABELS[group];

// 종류 → 묶음 표. 분류는 이 한 곳에만 둔다(#97 사용자 결정): 메신저 · 통화가 주류면 연락처, 피드에 콘텐츠를 공유하면 SNS.
// Instagram은 API에서는 연락처지만(보내고 받는 모양은 그대로) 화면에서는 SNS다. 종류가 늘면 여기에 한 줄을 더한다
const KIND_GROUPS = {
  github: 'sns',
  linkedin: 'sns',
  behance: 'sns',
  pinterest: 'sns',
  threads: 'sns',
  tiktok: 'sns',
  facebook: 'sns',
  x: 'sns',
  notion: 'sns',
  instagram: 'sns',
  discord: 'contact',
  line: 'contact',
  whatsapp: 'contact',
} as const satisfies Record<SocialKind, KindGroup>;

/** 그 묶음에 속하는 종류 */
export type SocialKindIn<G extends KindGroup> = {
  [K in SocialKind]: (typeof KIND_GROUPS)[K] extends G ? K : never;
}[SocialKind];

/**
 * 종류의 순서: 연결한 계정(GitHub · 디스코드) 먼저, 연락처로 입력하는 LINE · WhatsApp(서버 순서), 사용자 이름을 입력하는 종류(서버 순서, Instagram은 그 끝), 페이지 주소를 받는 Notion.
 * 입력 종류 목록(ENTERED_SOCIAL_LINKS)에서 만들어 종류가 늘어도 빠지지 않는다
 */
// 닫힌 목록 가운데 종류가 빠져도 컴파일이 못 잡는 유일한 곳이라 종류를 더할 때 여기도 챙긴다
const SOCIAL_KINDS: SocialKind[] = [
  'github',
  'discord',
  'line',
  'whatsapp',
  ...ENTERED_SOCIAL_LINKS.filter((type) => type !== 'notion'),
  'instagram',
  'notion',
];

/** 그 묶음의 종류를 위 순서로. 아이콘 줄과 프로필 수정의 묶음 · 추가 시트가 함께 쓴다 */
export const socialKindsIn = <G extends KindGroup>(group: G) =>
  SOCIAL_KINDS.filter(
    (kind): kind is SocialKindIn<G> => KIND_GROUPS[kind] === group,
  );

/** 종류의 이름 */
export const socialKindLabel = (kind: SocialKind) =>
  isLogoContact(kind) ? contactLabel(kind) : socialLinkLabel(kind);

// 연락처 종류의 입력 칸 앞부분. 디스코드(연결)와 WhatsApp(전화번호)은 없다
const CONTACT_PREFIXES: Partial<Record<LogoContact, string>> = {
  instagram: INSTAGRAM_PREFIX,
  line: LINE_PREFIX,
};

/** 입력 칸 앞에 보이는 주소 앞부분(Instagram은 instagram.com/, LINE은 line.me/R/ti/p/~). 디스코드 · WhatsApp · Notion은 없다 */
export const socialKindPrefix = (kind: SocialKind) =>
  isLogoContact(kind) ? CONTACT_PREFIXES[kind] : socialLinkPrefix(kind);

/** 종류의 로고. 아이콘 줄 · 프로필 수정의 줄 · 시트 · 추가 줄이 모두 이것을 본다 */
export const socialKindIcon = (kind: SocialKind) =>
  isLogoContact(kind) ? CONTACT_LOGOS[kind] : SOCIAL_LINKS[kind].icon;

/**
 * 프로필 보기의 아이콘 줄: 묶음(연락처 · SNS)마다 이름과 칸들. 칸은 종류 순서이고 사용자가 넣은 링크는 SNS 끝에 링크 아이콘으로 붙는다.
 * 주소가 없는 디스코드(사용자 id 없음)와 모르는 종류는 빼고, 칸이 없는 묶음은 돌려주지 않는다(빈 라벨을 그리지 않게)
 */
export function profileLinkGroups(
  socialLinks: SocialLink[],
  contacts: Contact[],
  links: ProfileLink[],
): { label: string; items: SocialLinkItem[] }[] {
  const items = new Map<string, SocialLinkItem>();
  for (const link of socialLinks) items.set(link.type, socialLinkItem(link));
  for (const { type, value, externalId } of contacts) {
    // 웹이 아직 모르는 종류는 건너뛴다
    if (!isLogoContact(type)) continue;
    const href = contactHref({ type, value, externalId });
    if (href)
      items.set(type, {
        icon: socialKindIcon(type),
        href,
        label: socialKindLabel(type),
      });
  }
  const custom = links.map((link) => ({
    icon: 'link' as const,
    href: link.url,
    label: linkLabel(link),
  }));
  return (Object.keys(GROUP_LABELS) as KindGroup[])
    .map((group) => ({
      label: GROUP_LABELS[group],
      items: [
        ...socialKindsIn(group).flatMap((kind) => items.get(kind) ?? []),
        ...(group === 'sns' ? custom : []),
      ],
    }))
    .filter((group) => group.items.length > 0);
}

/** 링크 이름: 넣은 제목, 없으면 주소의 호스트(서버가 스킴과 호스트가 있는 주소만 받는다) */
export const linkLabel = ({ url, title }: ProfileLink) =>
  title ?? url.replace(/^https?:\/\//i, '').split(/[/?#]/)[0];
