import type {
  IconName,
  SocialLink as SocialLinkItem,
} from '@dearby/design-system';
import type { ProfileLink, SocialLink, SocialLinkType } from '../model/types';

// 소셜 링크 종류마다 이름, 웹이 붙이는 주소 앞부분(서버 docs/api/profile.md "소셜 링크"), 링크 아이콘 줄의 로고와 말풍선.
// Notion은 받은 페이지 주소를 그대로 쓴다. Notion·Behance는 로고를 쓰지 않아 링크 아이콘이다(디자인 시스템 #23).
// Threads도 로고가 들어오기 전(디자인 시스템 #43, Meta 자료 대기)이라 링크 아이콘이다. 들어오면 icon만 더한다.
// TikTok · Facebook · X도 같다(디자인 시스템 #48). Facebook은 사용자 이름이 없으면 숫자 사용자 ID가 온다(같은 주소 꼴).
// Threads · TikTok은 주소의 사용자 이름 앞에 @가 붙는다(저장한 값에는 없다). Pinterest 말풍선은 Pinterest 지침의 행동 유도 문구다
const SOCIAL_LINKS: Record<
  SocialLinkType,
  { label: string; base?: string; icon?: IconName; tooltip?: string }
> = {
  github: { label: 'GitHub', base: 'https://github.com/', icon: 'github' },
  linkedin: {
    label: 'LinkedIn',
    base: 'https://www.linkedin.com/in/',
    icon: 'linkedin',
  },
  behance: { label: 'Behance', base: 'https://www.behance.net/' },
  pinterest: {
    label: 'Pinterest',
    base: 'https://www.pinterest.com/',
    icon: 'pinterest',
    tooltip: 'Pinterest에서 보기',
  },
  threads: { label: 'Threads', base: 'https://www.threads.com/@' },
  tiktok: { label: 'TikTok', base: 'https://www.tiktok.com/@' },
  facebook: { label: 'Facebook', base: 'https://www.facebook.com/' },
  x: { label: 'X', base: 'https://x.com/' },
  notion: { label: 'Notion' },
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
  const start = [prefix, OLD_PREFIXES[prefix]].find(
    (candidate) => candidate && address.startsWith(candidate),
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
export function socialLinkItem({
  type,
  username,
  url,
}: SocialLink): SocialLinkItem {
  const { label, base, icon = 'link', tooltip = label } = SOCIAL_LINKS[type];
  return {
    icon,
    href: base ? base + encodeURIComponent(username ?? '') : (url ?? ''),
    label: tooltip,
  };
}

/** 링크 이름: 넣은 제목, 없으면 주소의 호스트(서버가 스킴과 호스트가 있는 주소만 받는다) */
export const linkLabel = ({ url, title }: ProfileLink) =>
  title ?? url.replace(/^https?:\/\//i, '').split(/[/?#]/)[0];
