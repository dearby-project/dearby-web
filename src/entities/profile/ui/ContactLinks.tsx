'use client';

import { ButtonGroup, SocialLinks } from '@dearby/design-system';
import { profileLinkGroups } from '../lib/link';
import type { Contact } from '../model/types';
import { ContactList } from './ContactList';
import { openDiscordApp } from './ProfileSummary';

/**
 * 연락처만 그린다(프로필 머리의 연락처 부분과 같은 모양): 로고로 잇는 연락처(디스코드 · LINE · WhatsApp · Instagram)는 원 버튼 한 줄,
 * 이메일 · 전화는 아래 연락처 줄(누르면 복사, ↗는 메일 쓰기 · 전화 걸기). 팀 화면의 팀원 연락처가 쓴다
 */
export function ContactLinks({
  contacts,
  label,
}: {
  contacts: Contact[];
  /** 아이콘 줄의 읽기 이름(누구의 연락처인지) */
  label: string;
}) {
  const items = profileLinkGroups([], contacts, []).flatMap(
    (group) => group.items,
  );
  return (
    <>
      {items.length > 0 && (
        <div className="contents" onClick={openDiscordApp}>
          <ButtonGroup aria-label={label} className="flex-wrap gap-2.5">
            {items.map((item, index) => (
              <SocialLinks.Link key={index} {...item} />
            ))}
          </ButtonGroup>
        </div>
      )}
      <ContactList contacts={contacts} className="" />
    </>
  );
}
