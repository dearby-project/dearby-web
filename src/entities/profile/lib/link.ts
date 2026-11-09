import type { ProfileLink, SocialLink, SocialLinkType } from '../model/types';

// 소셜 링크 종류마다 이름과 웹이 붙이는 주소 앞부분(서버 docs/api/profile.md "소셜 링크"). Notion은 받은 페이지 주소를 그대로 쓴다
const SOCIAL_LINKS: Record<SocialLinkType, { label: string; base?: string }> = {
  github: { label: 'GitHub', base: 'https://github.com/' },
  linkedin: { label: 'LinkedIn', base: 'https://www.linkedin.com/in/' },
  behance: { label: 'Behance', base: 'https://www.behance.net/' },
  pinterest: { label: 'Pinterest', base: 'https://www.pinterest.com/' },
  notion: { label: 'Notion' },
};

/** 사용자가 입력하는 종류(github는 연결해서 넣는다) */
export const ENTERED_SOCIAL_LINKS = [
  'linkedin',
  'behance',
  'pinterest',
  'notion',
] as const satisfies SocialLinkType[];

export const socialLinkLabel = (type: SocialLinkType) =>
  SOCIAL_LINKS[type].label;

/** 입력 칸 앞에 보이는 주소 앞부분(linkedin.com/in/). Notion은 없다 */
export const socialLinkPrefix = (type: SocialLinkType) =>
  SOCIAL_LINKS[type].base?.replace(/^https:\/\/(www\.)?/, '');

/** 라틴 외 글자가 든 LinkedIn 이름도 있어 사용자 이름은 인코딩해 붙인다 */
export function socialLinkHref({ type, username, url }: SocialLink) {
  const { base } = SOCIAL_LINKS[type];
  return base ? base + encodeURIComponent(username ?? '') : (url ?? '');
}

/** 링크 이름: 넣은 제목, 없으면 주소의 호스트(서버가 스킴과 호스트가 있는 주소만 받는다) */
export const linkLabel = ({ url, title }: ProfileLink) =>
  title ?? url.replace(/^https?:\/\//i, '').split(/[/?#]/)[0];
