'use client';

import {
  Button,
  ListGroup,
  ListRow,
  toast,
  type IconName,
} from '@dearby/design-system';
import { CONTACT_ICONS, contactHref, contactLabel } from '../lib/contact';
import { phoneDisplay } from '../lib/phone';
import type { Contact, ContactType } from '../model/types';

// 줄로 보이는 연락처와 종류마다 왼쪽 아이콘(청록) · 오른쪽 ↗의 이름(디자인 시스템 README "ListRow" 연락처 줄).
// Instagram · 디스코드 · LINE · WhatsApp은 프로필로 잇는 것이라 링크 아이콘 줄에 있다(#51 사용자 결정 "둘 다 아이콘으로", lib/link.ts)
const KINDS: Partial<Record<ContactType, { icon: IconName; action: string }>> =
  {
    email: { icon: CONTACT_ICONS.email, action: '이메일 보내기' },
    phone: { icon: CONTACT_ICONS.phone, action: '전화 걸기' },
  };

/**
 * 연락처 목록(디자인 시스템 ListGroup · ListRow): 이메일 · 전화. 왼쪽 종류 아이콘, 가운데 값, 오른쪽 따로 누르는 ↗(메일 쓰기 · 전화 걸기).
 * 줄 전체는 값을 복사해 토스트로 알린다(화면 읽기에도 읽힌다). 종류 이름은 화면 읽기 전용 글자라 줄 버튼 이름이 "이메일 a@b.com 복사"로 들린다.
 * 서버가 인증한 이메일 · 전화(`verified: true`)는 화면 읽기 이름에만 "(인증됨)"을 붙인다(시안 ㉗-a에 표시가 없어 보이는 글자는 더하지 않는다).
 * 인증한 전화는 E.164(+821012345678)로 저장돼 있어 국내 표기(010-1234-5678)로 바꿔 보이고, 복사도 보이는 값을 복사한다(전화 걸기 주소는 받은 값 그대로).
 */
export function ContactList({
  contacts,
  className = 'mt-4',
}: {
  contacts: Contact[];
  className?: string;
}) {
  const rows = contacts.filter((contact) => KINDS[contact.type]);
  if (rows.length === 0) return null;
  return (
    <ListGroup className={className}>
      {rows.map((contact) => {
        const { type } = contact;
        const value =
          type === 'phone' ? phoneDisplay(contact.value) : contact.value;
        const { icon, action } = KINDS[type]!;
        const href = contactHref(contact);
        return (
          <ListRow
            key={type}
            icon={icon}
            title={
              <>
                <span className="sr-only">
                  {contactLabel(type)}
                  {contact.verified && '(인증됨)'}{' '}
                </span>
                {value}
                <span className="sr-only"> 복사</span>
              </>
            }
            onClick={() => void copy(value)}
            action={
              href && (
                <Button asChild variant="plain" size="icon-sm" icon="link">
                  <a href={href} aria-label={action} />
                </Button>
              )
            }
          />
        );
      })}
    </ListGroup>
  );
}

/** 클립보드에 넣고 토스트로 알린다. 권한이 없거나 막히면 그렇다고 알린다 */
async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    toast.error('복사하지 못했어요');
    return;
  }
  toast('복사했어요');
}
