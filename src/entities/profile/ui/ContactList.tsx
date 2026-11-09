'use client';

import { ListGroup, ListRow, TextSkeleton, toast } from '@dearby/design-system';
import { contactLabel } from '../lib/contact';
import type { Contact } from '../model/types';

/**
 * 연락처 목록(디자인 시스템 ListGroup · ListRow): 줄마다 값 하나. 줄 전체가 복사 버튼이고, 누르면 값을 복사해 토스트로 알린다(화면 읽기에도 읽힌다).
 * 종류 이름은 화면 읽기 전용 글자라 버튼 이름이 "이메일 a@b.com 복사"로 들린다.
 * 왼쪽 종류 아이콘·로고와 오른쪽 따로 누르는 ↗(전화 걸기·이메일 보내기·Instagram 새 탭·디스코드 새 탭, 주소는 contactHref)는 디자인 시스템 #41(ListRow 액션 자리·아이콘·로고) 뒤에 붙인다.
 * 이메일·전화는 본인 확인을 하지 않으니 확인 표시를 붙이지 않는다.
 */
export function ContactList({ contacts }: { contacts: Contact[] }) {
  if (contacts.length === 0) return null;
  return (
    <ListGroup className="mt-4">
      {contacts.map(({ type, value }) => (
        <ListRow
          key={type}
          title={
            <>
              <span className="sr-only">{contactLabel(type)} </span>
              {type === 'instagram' ? `@${value}` : value}
              <span className="sr-only"> 복사</span>
            </>
          }
          onClick={() => void copy(value)}
        />
      ))}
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
            title={<TextSkeleton variant="bodyLarge" className="w-48" />}
          />
        ))}
      </ListGroup>
    </div>
  );
}
