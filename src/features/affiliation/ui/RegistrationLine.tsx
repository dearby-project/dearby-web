'use client';

import Link from 'next/link';
import { Icon, Text } from '@dearby/design-system';
import { useProgramRegistration } from '@/entities/affiliation';
import { startNavigation } from '@/shared/lib';

/**
 * 사용자가 연 프로그램이 조직에 등록돼 있으면 여는 사람 줄 아래 "소속 회원이 연 활동 · {조직} ›"(계약 02 "활동 등록": 기관이 공식으로 연 것이 아니다).
 * 누르면 그 조직 화면. 등록이 없으면 그리지 않는다
 */
export function RegistrationLine({ programId }: { programId: string }) {
  const { data } = useProgramRegistration(programId);
  if (!data) return null;
  const href = `/organizations/${encodeURIComponent(data.organization.id)}`;
  return (
    <Text as="p" variant="caption" tone="muted" className="mt-1">
      소속 회원이 연 활동 ·{' '}
      <Link
        href={href}
        onNavigate={() => startNavigation(href)}
        className="inline-flex items-center font-semibold text-accent-foreground underline-offset-2 hover:underline"
      >
        {data.organization.name}
        <Icon name="chevronRight" className="size-3.5" />
      </Link>
    </Text>
  );
}
