import type { IconName } from '@dearby/design-system';
import type { Contact, ContactType } from '../model/types';

// 연락처 종류마다 이름(서버 docs/api/profile.md "연락처"). 응답에 오는 순서와 같다
const LABELS: Record<ContactType, string> = {
  email: '이메일',
  phone: '전화',
  instagram: 'Instagram',
  discord: '디스코드',
  line: 'LINE',
  whatsapp: 'WhatsApp',
};

/** 사용자가 입력하는 종류(discord는 연결한 디스코드 계정에서 가져온다) */
export const ENTERED_CONTACTS = [
  'email',
  'phone',
  'instagram',
  'line',
  'whatsapp',
] as const satisfies ContactType[];

export const contactLabel = (type: ContactType) => LABELS[type];

/** 줄로 보이는 연락처(이메일 · 전화)의 아이콘. 프로필의 연락처 목록과 프로필 수정의 연락처 묶음이 함께 쓴다 */
export const CONTACT_ICONS = {
  email: 'mail',
  phone: 'phone',
} as const satisfies Partial<Record<ContactType, IconName>>;

/** Instagram 입력 칸 앞에 보이는 주소 앞부분 */
export const INSTAGRAM_PREFIX = 'instagram.com/';

/** LINE 입력 칸 앞에 보이는 주소 앞부분(LINE이 앱으로 바로 여는 주소로 등록해 둔 /R/ 경로) */
export const LINE_PREFIX = 'line.me/R/ti/p/~';

/** 디스코드 웹 프로필 주소 앞부분(뒤에 사용자 id를 붙인다) */
const DISCORD_PROFILE = 'https://discord.com/users/';

/**
 * 누르면 갈 주소: 이메일은 메일 쓰기, 전화는 걸기(숫자와 +만 남긴다), Instagram · LINE · WhatsApp은 프로필 · 대화 주소(값을 인코딩해 붙인다).
 * 디스코드는 사용자 이름 주소가 없어 사용자 id(externalId)로 프로필 주소를 만든다(서버 docs/api/profile.md "연락처"). id가 없거나 모르는 종류면 null
 */
export function contactHref({
  type,
  value,
  externalId,
}: Pick<Contact, 'type' | 'value' | 'externalId'>) {
  switch (type) {
    case 'email':
      return `mailto:${value}`;
    case 'phone':
      return `tel:${value.replace(/[^\d+]/g, '')}`;
    case 'instagram':
      return `https://www.instagram.com/${encodeURIComponent(value)}`;
    case 'line':
      return `https://${LINE_PREFIX}${encodeURIComponent(value)}`;
    case 'whatsapp':
      return `https://wa.me/${encodeURIComponent(value)}`;
    case 'discord':
      return externalId ? DISCORD_PROFILE + externalId : null;
    default:
      return null;
  }
}

/** 브라우저가 알려 주는 기기 정보(User-Agent Client Hints). Chromium 계열에만 있다 */
type UserAgentData = {
  brands: { brand: string }[];
  mobile: boolean;
  platform: string;
};
const PC_PLATFORMS = ['macOS', 'Windows', 'Linux'];

/**
 * 디스코드 웹 프로필 주소(href)를 PC 디스코드 앱으로 열 앱 주소(#66). 앱 열기를 시도하지 않을 곳이면 null이고 웹 주소를 그대로 연다.
 * - discord://-/users/{id}는 디스코드가 문서로 밝힌 형식이 아니다(커뮤니티 패키지 discordprotocolurls의 설명). 바뀌어도 웹 열기가 남는다.
 * - Chromium 계열 PC(macOS·Windows·Linux)만 시도한다. Chromium은 처리기가 없으면 열기 창 없이 콘솔 오류만 남기고(external_protocol_handler.cc)
 *   페이지는 그대로다. Firefox는 알 수 없는 프로토콜이면 오류 화면으로 바뀔 수 있고(unknownProtocolFound), Safari는 확인하지 못해 빼둔다.
 * - 휴대폰·태블릿은 웹 주소가 유니버설 링크·앱 링크로 앱을 연다. iPadOS는 Mac으로 보이지만 브라우저가 모두 WebKit이라 기기 정보가 없어 빠진다
 */
export function discordAppHref(href: string) {
  const agent = (navigator as Navigator & { userAgentData?: UserAgentData })
    .userAgentData;
  const pc =
    agent &&
    !agent.mobile &&
    agent.brands.some(({ brand }) => brand === 'Chromium') &&
    PC_PLATFORMS.includes(agent.platform);
  return pc && href.startsWith(DISCORD_PROFILE)
    ? `discord://-/users/${href.slice(DISCORD_PROFILE.length)}`
    : null;
}
