'use client';

import { ProfileHeader, SocialLinks, Text } from '@dearby/design-system';
import { linkLabel, socialLinkHref, socialLinkLabel } from '../lib/link';
import type { PublicProfile } from '../model/types';

const joinedMonth = new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric',
  month: 'long',
  timeZone: 'Asia/Seoul',
});

/**
 * 프로필 머리(시안 ㉗-a·㉗-i): 사진 자리(이름 첫 글자 원) 옆 이름·@핸들·직업, 아래 소개(3줄까지)·가입 시기·링크 아이콘 줄.
 * 디자인 시스템 ProfileHeader의 사진·이름·가입 부품을 쓰고, 3줄 자르기가 없는 소개와 주소가 없는 소셜 줄만 바꿔 그린다.
 * 디자인 시스템 아이콘에 GitHub 말고는 서비스 로고가 없어 나머지는 링크 아이콘과 이름 말풍선으로 보인다.
 * joinedAt은 내 프로필에만 있다(다른 사람 프로필에는 가입일이 오지 않는다).
 */
export function ProfileSummary({
  profile,
  joinedAt,
}: {
  profile: PublicProfile;
  joinedAt?: string;
}) {
  const { name, handle, job, bio, socialLinks, links } = profile;
  const person = {
    initial: Array.from(name)[0] ?? '',
    name,
    handle,
    job: job ?? '',
    joined: joinedAt ? joinedMonth.format(new Date(joinedAt)) : '',
  };
  const items = [
    ...socialLinks.map((link) => ({
      icon:
        link.type === 'github' ? ('githubMark' as const) : ('link' as const),
      href: socialLinkHref(link),
      label: socialLinkLabel(link.type),
    })),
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
        <SocialLinks className="mt-3 flex-wrap">
          {items.map((item, index) => (
            <SocialLinks.Link key={index} {...item} />
          ))}
        </SocialLinks>
      )}
    </ProfileHeader>
  );
}
