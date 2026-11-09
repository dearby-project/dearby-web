'use client';

import {
  Button,
  ListGroup,
  ListRow,
  Skeleton,
  TextSkeleton,
  toast,
  type IconName,
} from '@dearby/design-system';
import { contactHref, contactLabel } from '../lib/contact';
import type { Contact, ContactType } from '../model/types';

// 줄로 보이는 연락처와 종류마다 왼쪽 아이콘(청록) · 오른쪽 ↗의 이름(디자인 시스템 README "ListRow" 연락처 줄).
// Instagram · 디스코드는 프로필로 잇는 것이라 링크 아이콘 줄에 있다(#51 사용자 결정 "둘 다 아이콘으로", lib/link.ts)
const KINDS: Partial<Record<ContactType, { icon: IconName; action: string }>> =
  {
    email: { icon: 'mail', action: '이메일 보내기' },
    phone: { icon: 'phone', action: '전화 걸기' },
  };

/**
 * 연락처 목록(디자인 시스템 ListGroup · ListRow): 이메일 · 전화. 왼쪽 종류 아이콘, 가운데 값, 오른쪽 따로 누르는 ↗(메일 쓰기 · 전화 걸기).
 * 줄 전체는 값을 복사해 토스트로 알린다(화면 읽기에도 읽힌다). 종류 이름은 화면 읽기 전용 글자라 줄 버튼 이름이 "이메일 a@b.com 복사"로 들린다.
 * 이메일 · 전화는 본인 확인을 하지 않으니 확인 표시를 붙이지 않는다.
 */
export function ContactList({ contacts }: { contacts: Contact[] }) {
  const rows = contacts.filter((contact) => KINDS[contact.type]);
  if (rows.length === 0) return null;
  return (
    <ListGroup className="mt-4">
      {rows.map((contact) => {
        const { type, value } = contact;
        const { icon, action } = KINDS[type]!;
        const href = contactHref(contact);
        return (
          <ListRow
            key={type}
            icon={icon}
            title={
              <>
                <span className="sr-only">{contactLabel(type)} </span>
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

/** 불러오는 동안의 연락처 목록(ContactList와 같은 줄 높이·여백): 아이콘 자리와 값. 몇 줄인지 모르니 두 줄로 둔다 */
export function ContactListSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <div aria-hidden>
      <ListGroup className="mt-4">
        {Array.from({ length: rows }, (_, i) => (
          <ListRow
            key={i}
            media={<Skeleton className="size-[22px] rounded-full" />}
            title={<TextSkeleton variant="bodyLarge" className="w-48" />}
          />
        ))}
      </ListGroup>
    </div>
  );
}
