import type {
  IconName,
  SocialLink as SocialLinkItem,
} from '@dearby/design-system';
import type { ProfileLink, SocialLink, SocialLinkType } from '../model/types';

// 소셜 링크 종류마다 이름, 웹이 붙이는 주소 앞부분(서버 docs/api/profile.md "소셜 링크"), 링크 아이콘 줄의 로고와 말풍선.
// Notion은 받은 페이지 주소를 그대로 쓴다. Notion·Behance는 로고를 쓰지 않아 링크 아이콘이다(디자인 시스템 #23).
// Threads도 로고가 들어오기 전(디자인 시스템 #43, Meta 자료 대기)이라 링크 아이콘이다. 들어오면 icon만 더한다.
// Threads만 주소의 사용자 이름 앞에 @가 붙는다(저장한 값에는 없다). Pinterest 말풍선은 Pinterest 지침의 행동 유도 문구다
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
  notion: { label: 'Notion' },
};

/** 사용자가 입력하는 종류(github는 연결해서 넣는다) */
export const ENTERED_SOCIAL_LINKS = [
  'linkedin',
  'behance',
  'pinterest',
  'threads',
  'notion',
] as const satisfies SocialLinkType[];

export const socialLinkLabel = (type: SocialLinkType) =>
  SOCIAL_LINKS[type].label;

/** 입력 칸 앞에 보이는 주소 앞부분(linkedin.com/in/, threads.com/@). Notion은 없다 */
export const socialLinkPrefix = (type: SocialLinkType) =>
  SOCIAL_LINKS[type].base?.replace(/^https:\/\/(www\.)?/, '');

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
