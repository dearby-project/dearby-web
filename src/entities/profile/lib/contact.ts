import type { Contact, ContactType } from '../model/types';

// 연락처 종류마다 이름(서버 docs/api/profile.md "연락처"). 응답에 오는 순서와 같다
const LABELS: Record<ContactType, string> = {
  email: '이메일',
  phone: '전화',
  instagram: 'Instagram',
  discord: '디스코드',
};

/** 사용자가 입력하는 종류(discord는 연결한 디스코드 계정에서 가져온다) */
export const ENTERED_CONTACTS = [
  'email',
  'phone',
  'instagram',
] as const satisfies ContactType[];

export const contactLabel = (type: ContactType) => LABELS[type];

/** Instagram 입력 칸 앞에 보이는 주소 앞부분 */
export const INSTAGRAM_PREFIX = 'instagram.com/';

/**
 * 누르면 갈 주소: 이메일은 메일 쓰기, 전화는 걸기(숫자와 +만 남긴다), Instagram은 프로필 주소.
 * 디스코드는 사용자 이름 주소가 없어 사용자 id(externalId)로 프로필 주소를 만든다(서버 docs/api/profile.md "연락처"). id가 없으면 null
 */
export function contactHref({ type, value, externalId }: Contact) {
  if (type === 'email') return `mailto:${value}`;
  if (type === 'phone') return `tel:${value.replace(/[^\d+]/g, '')}`;
  if (type === 'instagram')
    return `https://www.instagram.com/${encodeURIComponent(value)}`;
  return externalId ? `https://discord.com/users/${externalId}` : null;
}
