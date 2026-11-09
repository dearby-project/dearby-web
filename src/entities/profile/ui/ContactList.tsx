'use client';

import { Fragment, useState } from 'react';
import { Text, TextSkeleton } from '@dearby/design-system';
import { contactHref, contactLabel } from '../lib/contact';
import type { Contact } from '../model/types';

/** 디스코드 사용자 이름: 주소가 없어 누르면 이름을 복사한다(친구 추가에 쓴다) */
function DiscordName({ name }: { name: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(name);
    } catch {
      return; // 권한이 없으면 이름이 보이는 그대로 둔다
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      type="button"
      onClick={() => void copy()}
      className="flex min-w-0 items-baseline gap-2 text-left"
    >
      <Text as="span" variant="body" truncate>
        {name}
      </Text>
      <Text variant="caption" tone="accent" aria-live="polite" nowrap>
        {copied ? '복사했어요' : '복사'}
      </Text>
    </button>
  );
}

/**
 * 연락처 목록: 왼쪽 종류 이름, 오른쪽 값. 이메일은 메일 쓰기, 전화는 걸기, Instagram은 새 탭의 프로필, 디스코드는 이름 복사.
 * 디자인 시스템에 이메일·전화 아이콘이 없고 Instagram·디스코드 로고는 상표 지침을 확인하기 전이라 글자로 보인다.
 * 이메일·전화는 본인 확인을 하지 않으니 확인 표시를 붙이지 않는다.
 */
export function ContactList({ contacts }: { contacts: Contact[] }) {
  if (contacts.length === 0) return null;
  return (
    <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 gap-y-2">
      {contacts.map((contact) => {
        const href = contactHref(contact);
        const newTab = contact.type === 'instagram';
        return (
          <Fragment key={contact.type}>
            <Text as="dt" variant="caption" tone="muted">
              {contactLabel(contact.type)}
            </Text>
            <dd className="min-w-0">
              {href ? (
                <a
                  href={href}
                  target={newTab ? '_blank' : undefined}
                  rel={newTab ? 'noopener noreferrer' : undefined}
                  className="block min-w-0 hover:underline"
                >
                  <Text variant="body" tone="accent" truncate block>
                    {contact.type === 'instagram' ? '@' : ''}
                    {contact.value}
                  </Text>
                  {newTab && <span className="sr-only"> (새 탭)</span>}
                </a>
              ) : (
                <DiscordName name={contact.value} />
              )}
            </dd>
          </Fragment>
        );
      })}
    </dl>
  );
}

/** 불러오는 동안의 연락처 목록(ContactList와 같은 칸·간격). 몇 줄인지 모르니 두 줄로 둔다 */
export function ContactListSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <div
      aria-hidden
      className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 gap-y-2"
    >
      {Array.from({ length: rows }, (_, i) => (
        <Fragment key={i}>
          <TextSkeleton variant="caption" className="w-12" />
          <TextSkeleton variant="body" className="w-44" />
        </Fragment>
      ))}
    </div>
  );
}
