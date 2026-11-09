'use client';

import {
  ListGroup,
  ListRow,
  ProfileHeaderSkeleton,
  Skeleton,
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

/** 불러오는 동안의 연락처 목록(ContactList와 같은 줄 높이·여백): 아이콘 자리와 값. 이메일·전화 두 줄 */
function ContactListSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <div aria-hidden>
      <ListGroup className="mt-4">
        {Array.from({ length: rows }, (_, i) => (
          <ListRow
            key={i}
            media={<Skeleton className="size-[22px] rounded-full" />}
            title={<TextSkeleton variant="bodyLarge" className="w-48" />}
          />
        ))}
      </ListGroup>
    </div>
  );
}
