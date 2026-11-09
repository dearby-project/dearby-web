'use client';

import {
  ProfileHeader,
  ProfileHeaderSkeleton,
  SocialLinks,
  SocialLinksSkeleton,
  Text,
} from '@dearby/design-system';
import { linkLabel, profileLinkItems } from '../lib/link';
import type { PublicProfile } from '../model/types';
import { ContactList, ContactListSkeleton } from './ContactList';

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
        <SocialLinks className="mt-3 flex-wrap">
          {items.map((item, index) => (
            <SocialLinks.Link key={index} {...item} />
          ))}
        </SocialLinks>
      )}
      <ContactList contacts={profile.contacts} />
    </ProfileHeader>
  );
}

/**
 * 불러오는 동안의 프로필 머리(ProfileSummary와 같은 조립): 사진·이름 줄, 가입(joined일 때), 링크 아이콘 줄, 연락처.
 * 있을 때만인 소개는 뺀다(디자인 시스템 스켈레톤 규칙)
 */
export function ProfileSummarySkeleton({ joined }: { joined?: boolean }) {
  return (
    <ProfileHeaderSkeleton>
      <div className="flex items-center gap-4">
        <ProfileHeaderSkeleton.Avatar />
        <ProfileHeaderSkeleton.Name />
      </div>
      {joined && <ProfileHeaderSkeleton.Joined />}
      <SocialLinksSkeleton className="mt-3" />
      <ContactListSkeleton />
    </ProfileHeaderSkeleton>
  );
}
