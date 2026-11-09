'use client';

import {
  Icon,
  ListGroup,
  ListRow,
  Text,
  TextSkeleton,
  toast,
} from '@dearby/design-system';
import { contactHref, contactLabel } from '../lib/contact';
import type { Contact } from '../model/types';

/**
 * 연락처 목록(디자인 시스템 ListGroup · ListRow): 왼쪽 종류 이름, 오른쪽 값. 이메일은 메일 쓰기, 전화는 걸기, Instagram은 새 탭의 프로필(↗),
 * 디스코드는 주소가 없어 누르면 이름을 복사한다(친구 추가에 쓴다). 복사했는지는 토스트로 알린다(화면 읽기에도 읽힌다).
 * 디자인 시스템에 이메일·전화 아이콘이 없고 Instagram·디스코드 로고는 상표 지침을 확인하기 전이라 글자로 보인다.
 * 이메일·전화는 본인 확인을 하지 않으니 확인 표시를 붙이지 않는다.
 */
export function ContactList({ contacts }: { contacts: Contact[] }) {
  if (contacts.length === 0) return null;
  return (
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
                    복사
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
