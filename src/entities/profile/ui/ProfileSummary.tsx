'use client';

import { useId, type MouseEvent } from 'react';
import {
  Avatar,
  ButtonGroup,
  ProfileHeader,
  SocialLinks,
  Text,
  toast,
  type SocialLink,
} from '@dearby/design-system';
import { discordAppHref } from '../lib/contact';
import { profileLinkGroups } from '../lib/link';
import type { PublicProfile } from '../model/types';
import { ContactList } from './ContactList';
import { JobLines } from './JobLines';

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
 * 아이콘 줄 한 묶음(#97): 라벨(프로필 수정의 묶음 제목과 같은 글자 계층) 바로 아래 원 버튼 가로 한 줄, 넘치면 줄바꿈.
 * 줄은 디자인 시스템 SocialLinks와 같은 조립(ButtonGroup · 간격 10)이고 묶음 이름만 라벨로 잇는다
 */
function LinkGroup({ label, items }: { label: string; items: SocialLink[] }) {
  const id = useId();
  return (
    <>
      <Text id={id} as="p" variant="caption" tone="muted" className="mt-4">
        {label}
      </Text>
      <ButtonGroup aria-labelledby={id} className="mt-1.5 flex-wrap gap-2.5">
        {items.map((item, index) => (
          <SocialLinks.Link key={index} {...item} />
        ))}
      </ButtonGroup>
    </>
  );
}

/**
 * 프로필 머리(시안 ㉗-a·㉗-i): 사진(없거나 불러오지 못하면 이름 첫 글자 원) 옆 이름·@핸들·직업(현직업 줄 · 희망 배지, ui/JobLines), 아래 소개(3줄까지)·가입 시기·아이콘 줄 두 묶음·연락처(이메일·전화).
 * 디자인 시스템 ProfileHeader의 이름·가입 부품을 쓰고, 사진(ProfileHeader.Avatar는 주소를 받지 않아 같은 크기의 Avatar)과
 * 3줄 자르기가 없는 소개, 주소가 없는 소셜 줄만 바꿔 그린다.
 * 아이콘 줄은 "연락처"(디스코드·LINE·WhatsApp)와 "SNS"(GitHub·LinkedIn·Instagram 등, 끝에 사용자가 넣은 링크) 두 묶음이고(#97, 분류와 순서는 lib/link.ts),
 * 보일 칸이 없는 묶음은 라벨도 그리지 않는다. 서비스는 로고(라이트 검정·다크 흰색), 사용자가 넣은 링크는 링크 아이콘과 이름 말풍선이다.
 * joinedAt은 내 프로필에만 있다(다른 사람 프로필에는 가입일이 오지 않는다).
 */
export function ProfileSummary({
  profile,
  joinedAt,
}: {
  profile: PublicProfile;
  joinedAt?: string;
}) {
  const { name, handle, bio, socialLinks, links, contacts, imageUrl } = profile;
  const person = {
    initial: Array.from(name)[0] ?? '',
    name,
    handle,
    job: '',
    joined: joinedAt ? joinedMonth.format(new Date(joinedAt)) : '',
  };
  const groups = profileLinkGroups(socialLinks, contacts, links);
  return (
    <ProfileHeader p={person}>
      <div className="flex items-center gap-4">
        <Avatar
          aria-hidden
          size="lg"
          src={imageUrl ?? undefined}
          fallback={person.initial}
        />
        {/* 디자인 시스템 ProfileHeader.Name과 같은 이름 · 핸들 글자 계층이고, 직업 자리만 한 줄 글(Person.job)이 아니라 현직업 여러 줄 · 희망 배지다 */}
        <div className="min-w-0 break-words">
          <Text as="h2" variant="title">
            {name}
          </Text>
          <Text as="small" variant="caption" tone="muted">
            @{handle}
          </Text>
          <JobLines profile={profile} />
        </div>
      </div>
      {bio && (
        <Text variant="body" lines={3} pre className="mt-3.5">
          {bio}
        </Text>
      )}
      {joinedAt && <ProfileHeader.Joined />}
      {groups.length > 0 && (
        <div className="contents" onClick={openDiscordApp}>
          {groups.map((group) => (
            <LinkGroup key={group.label} {...group} />
          ))}
        </div>
      )}
      <ContactList contacts={contacts} />
    </ProfileHeader>
  );
}
