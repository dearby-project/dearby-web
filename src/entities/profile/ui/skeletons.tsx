'use client';

import { Fragment } from 'react';
import {
  ProfileHeaderSkeleton,
  SocialLinksSkeleton,
  TextSkeleton,
} from '@dearby/design-system';

// 프로필 머리의 불러오는 동안 모양. 내 프로필로 가는 동안(AppShell의 도착 화면)도 쓰고 홈의 첫 JS에 실리니 프로필 머리와 다른 파일에 둔다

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

/** 불러오는 동안의 연락처 목록(ContactList와 같은 칸·간격). 몇 줄인지 모르니 두 줄로 둔다 */
function ContactListSkeleton({ rows = 2 }: { rows?: number }) {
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
