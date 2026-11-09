'use client';

import { useState } from 'react';
import {
  Icon,
  ListGroup,
  ListRow,
  Text,
  TextSkeleton,
} from '@dearby/design-system';
import { contactHref, contactLabel } from '../lib/contact';
import type { Contact } from '../model/types';

/**
 * 연락처 목록(디자인 시스템 ListGroup · ListRow): 왼쪽 종류 이름, 오른쪽 값. 이메일은 메일 쓰기, 전화는 걸기, Instagram은 새 탭의 프로필(↗),
 * 디스코드는 주소가 없어 누르면 이름을 복사한다(친구 추가에 쓴다).
 * 디자인 시스템에 이메일·전화 아이콘이 없고 Instagram·디스코드 로고는 상표 지침을 확인하기 전이라 글자로 보인다.
 * 이메일·전화는 본인 확인을 하지 않으니 확인 표시를 붙이지 않는다.
 */
export function ContactList({ contacts }: { contacts: Contact[] }) {
  const [copied, setCopied] = useState(false);
  if (contacts.length === 0) return null;

  const copy = async (name: string) => {
    try {
      await navigator.clipboard.writeText(name);
    } catch {
      return; // 권한이 없으면 이름이 보이는 그대로 둔다
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <ListGroup className="mt-4">
        {contacts.map((contact) => {
          const title = contactLabel(contact.type);
          const href = contactHref(contact);
          if (!href)
            return (
              <ListRow
                key={contact.type}
                title={title}
                trailing={
                  <>
                    {contact.value}
                    <Text variant="caption" tone="accent" nowrap>
                      {copied ? '복사했어요' : '복사'}
                    </Text>
                  </>
                }
                onClick={() => void copy(contact.value)}
              />
            );
          if (contact.type === 'instagram')
            return (
              <ListRow
                key={contact.type}
                asChild
                title={title}
                trailing={
                  <>
                    @{contact.value}
                    <Icon name="link" className="size-4" />
                    <span className="sr-only">(새 탭)</span>
                  </>
                }
              >
                <a href={href} target="_blank" rel="noopener noreferrer" />
              </ListRow>
            );
          return (
            <ListRow
              key={contact.type}
              asChild
              title={title}
              trailing={contact.value}
            >
              <a href={href} />
            </ListRow>
          );
        })}
      </ListGroup>
      {/* 버튼 안의 글자는 버튼 이름에 묶여 알림으로 읽히지 않아, 복사했음은 목록 밖 status로 알린다(처음부터 두고 글자만 바꾼다) */}
      <span role="status" className="sr-only">
        {copied ? '복사했어요' : ''}
      </span>
    </>
  );
}

/** 불러오는 동안의 연락처 목록(ContactList와 같은 줄 높이·여백). 몇 줄인지 모르니 두 줄로 둔다 */
export function ContactListSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <div aria-hidden>
      <ListGroup className="mt-4">
        {Array.from({ length: rows }, (_, i) => (
          <ListRow
            key={i}
            title={<TextSkeleton variant="bodyLarge" className="w-14" />}
            trailing={<TextSkeleton variant="body" className="w-40" />}
          />
        ))}
      </ListGroup>
    </div>
  );
}
