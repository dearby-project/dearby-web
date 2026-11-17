'use client';

import Link from 'next/link';
import { Avatar, Button, Text } from '@dearby/design-system';
import { QR_PATH } from '@/entities/card';
import { ContactLinks } from '@/entities/profile';
import type { TeamMember } from '@/entities/team';
import { startNavigation } from '@/shared/lib';

const nameOf = (member: TeamMember) =>
  member.name ?? member.handle ?? '이름 없음';

/**
 * 지원 전 팀의 팀원 연락처(계약 02 "지원 전에 꾸린 팀은 연락처가 이미 공개된 사이이므로 팀 화면에서 서로의 연락처를 봅니다", 서버 #279).
 * 서버가 연락처를 실어 준 팀원(나를 뺀 지원 전 팀의 팀원)마다 이름과 그 연락처(공개 연락처 + 내게 건넨 명함에 담은 연락처).
 * 보이는 것이 없으면 "공개한 연락처가 없어요". 아직 명함을 받지 않은 팀원이 있으면 아래에 명함 주고받기를 권한다(QR 탭으로)
 */
export function MemberContacts({ members }: { members: TeamMember[] }) {
  const shown = members.filter((member) => member.contacts != null);
  if (shown.length === 0) return null;
  const noCard = shown.filter((member) => !member.receivedCardId);
  return (
    <section className="flex flex-col gap-2" aria-labelledby="team-contacts">
      <Text id="team-contacts" as="h2" variant="rowTitle" className="px-1">
        팀원 연락처
      </Text>
      <div className="flex flex-col gap-4">
        {shown.map((member) => (
          <div key={member.userId} className="flex flex-col gap-2">
            <div className="flex items-center gap-2 px-1">
              <Avatar
                size="sm"
                src={member.imageUrl ?? undefined}
                fallback={nameOf(member).slice(0, 1)}
              />
              <Text as="h3" variant="innerTitle" className="min-w-0 truncate">
                {nameOf(member)}
              </Text>
            </div>
            {member.contacts!.length > 0 ? (
              <ContactLinks
                contacts={member.contacts!}
                label={`${nameOf(member)} 연락처`}
              />
            ) : (
              <Text as="p" variant="caption" tone="muted" className="px-1">
                공개한 연락처가 없어요
              </Text>
            )}
          </div>
        ))}
      </div>
      {noCard.length > 0 && (
        <div className="flex items-center gap-3 px-1">
          <Text as="p" variant="caption" tone="muted" className="flex-1">
            {noCard.map(nameOf).join(', ')}님에게는 아직 명함을 받지 않았어요.
            명함을 주고받으면 명함에 담은 연락처도 여기에 보여요
          </Text>
          <Button asChild variant="mint" size="sm" className="shrink-0">
            <Link href={QR_PATH} onNavigate={() => startNavigation(QR_PATH)}>
              명함 주고받기
            </Link>
          </Button>
        </div>
      )}
    </section>
  );
}
