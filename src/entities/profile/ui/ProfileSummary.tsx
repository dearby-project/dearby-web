'use client';

import type { MouseEvent } from 'react';
import { ProfileHeader, SocialLinks, Text, toast } from '@dearby/design-system';
import { discordAppHref } from '../lib/contact';
import { linkLabel, profileLinkItems } from '../lib/link';
import type { PublicProfile } from '../model/types';
import { ContactList } from './ContactList';

/**
 * PC에서 디스코드 아이콘을 누르면 앱 주소를 먼저 열고(Chrome은 "Discord을(를) 여시겠습니까?" 창), 웹 프로필을 여는 토스트를 띄운다(#66).
 * 앱이 있는지는 알 수 없어 보지 않는다. 링크는 웹 주소 그대로라 보조키 · 가운데 누르기 · 오른쪽 메뉴 · 휴대폰은 새 탭으로 연다.
 * 토스트는 행동 버튼이 있어 스스로 닫히지 않는다(Material 3 스낵바 접근성 "Snackbars with actions shouldn't auto-dismiss").
 * 같은 id라 여러 번 눌러도 하나만 남는다
 */
function openDiscordApp(event: MouseEvent<HTMLElement>) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey) return;
  if (event.shiftKey || event.altKey) return;
  const link = (event.target as Element).closest('a');
  const app = link && discordAppHref(link.href);
  if (!app) return;
  event.preventDefault();
  window.location.href = app;
  toast('디스코드 앱으로 열어요', {
    id: 'discord-app',
    duration: Infinity,
    cancel: { label: '닫기', onClick: () => {} },
    action: {
      label: '브라우저에서 열기',
      onClick: () => window.open(link.href, '_blank', 'noopener'),
    },
  });
}

const joinedMonth = new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric',
  month: 'long',
  timeZone: 'Asia/Seoul',
});

/**
 * 프로필 머리(시안 ㉗-a·㉗-i): 사진 자리(이름 첫 글자 원) 옆 이름·@핸들·직업, 아래 소개(3줄까지)·가입 시기·링크 아이콘 줄·연락처(이메일·전화).
 * 디자인 시스템 ProfileHeader의 사진·이름·가입 부품을 쓰고, 3줄 자르기가 없는 소개와 주소가 없는 소셜 줄만 바꿔 그린다.
 * 링크 아이콘 줄에는 소셜 링크와 프로필로 잇는 연락처(Instagram·디스코드)가 함께 들어간다(#51, 순서는 lib/link.ts).
 * GitHub·LinkedIn·Pinterest·디스코드는 서비스 로고(라이트 검정·다크 흰색), 그 밖의 소셜 링크·Instagram과 링크는 링크 아이콘과 이름 말풍선이다.
 * joinedAt은 내 프로필에만 있다(다른 사람 프로필에는 가입일이 오지 않는다).
 */
export function ProfileSummary({
  profile,
  joinedAt,
}: {
  profile: PublicProfile;
  joinedAt?: string;
}) {
  const { name, handle, job, bio, socialLinks, links, contacts } = profile;
  const person = {
    initial: Array.from(name)[0] ?? '',
    name,
    handle,
    job: job ?? '',
    joined: joinedAt ? joinedMonth.format(new Date(joinedAt)) : '',
  };
  const items = [
    ...profileLinkItems(socialLinks, contacts),
    ...links.map((link) => ({
      icon: 'link' as const,
      href: link.url,
      label: linkLabel(link),
    })),
  ];
  return (
    <ProfileHeader p={person}>
      <div className="flex items-center gap-4">
        <ProfileHeader.Avatar />
        <ProfileHeader.Name className="min-w-0 break-words" />
      </div>
      {bio && (
        <Text variant="body" lines={3} pre className="mt-3.5">
          {bio}
        </Text>
      )}
      {joinedAt && <ProfileHeader.Joined />}
      {items.length > 0 && (
        <div className="contents" onClick={openDiscordApp}>
          <SocialLinks className="mt-3 flex-wrap">
            {items.map((item, index) => (
              <SocialLinks.Link key={index} {...item} />
            ))}
          </SocialLinks>
        </div>
      )}
      <ContactList contacts={profile.contacts} />
    </ProfileHeader>
  );
}
