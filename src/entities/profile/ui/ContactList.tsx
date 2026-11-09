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

// 종류마다 왼쪽 아이콘과 오른쪽 ↗의 이름(디자인 시스템 README "ListRow" 연락처 줄). 메일·전화는 청록 아이콘,
// 디스코드는 블러플로 칠한 공식 로고, Instagram은 로고를 넣지 않아 링크 아이콘이다. Instagram·디스코드는 새 탭으로 연다
const KINDS: Record<
  ContactType,
  { icon: IconName; action: string; newTab?: boolean; className?: string }
> = {
  email: { icon: 'mail', action: '이메일 보내기' },
  phone: { icon: 'phone', action: '전화 걸기' },
  instagram: { icon: 'link', action: 'Instagram에서 열기', newTab: true },
  discord: {
    icon: 'discord',
    action: '디스코드에서 열기',
    newTab: true,
    className: '[--logo-color:#5865F2]',
  },
};

/**
 * 연락처 목록(디자인 시스템 ListGroup · ListRow): 왼쪽 종류 아이콘, 가운데 값, 오른쪽 따로 누르는 ↗.
 * 줄 전체는 값을 복사해 토스트로 알리고(화면 읽기에도 읽힌다), ↗는 메일 쓰기·전화 걸기·Instagram·디스코드 프로필(새 탭)이다.
 * 종류 이름은 화면 읽기 전용 글자라 줄 버튼 이름이 "이메일 a@b.com 복사"로 들린다. 디스코드는 사용자 이름을 보이고 복사하며,
 * 숫자 사용자 id(externalId)는 ↗ 주소에만 쓴다(없으면 ↗ 없음). 이메일·전화는 본인 확인을 하지 않으니 확인 표시를 붙이지 않는다.
 */
export function ContactList({ contacts }: { contacts: Contact[] }) {
  if (contacts.length === 0) return null;
  return (
    <ListGroup className="mt-4">
      {contacts.map((contact) => {
        const { type, value } = contact;
        const { icon, action, newTab, className } = KINDS[type];
        const href = contactHref(contact);
        return (
          <ListRow
            key={type}
            icon={icon}
            className={className}
            title={
              <>
                <span className="sr-only">{contactLabel(type)} </span>
                {type === 'instagram' ? `@${value}` : value}
                <span className="sr-only"> 복사</span>
              </>
            }
            onClick={() => void copy(value)}
            action={
              href && (
                <Button asChild variant="plain" size="icon-sm" icon="link">
                  <a
                    href={href}
                    target={newTab ? '_blank' : undefined}
                    rel={newTab ? 'noopener noreferrer' : undefined}
                    aria-label={newTab ? `${action} (새 탭)` : action}
                  />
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
