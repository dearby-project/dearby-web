'use client';

import Link from 'next/link';
import {
  Avatar,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Icon,
  Text,
} from '@dearby/design-system';
import {
  organizationLogoOf,
  type OrganizationSummary,
} from '@/entities/program';
import { startNavigation } from '@/shared/lib';

const hrefOf = (id: string) => `/organizations/${id}`;
const LINE =
  'relative touch-target mt-1.5 flex min-h-8 max-w-full items-center gap-2 rounded-md text-body [&>svg]:size-[15px] [&>svg]:shrink-0 [&>svg]:text-muted-foreground';

/**
 * 프로그램 화면의 조직 줄(시안 ⑤ ⑥): 상위 조직이 없으면 줄 끝이 오른쪽 꺾쇠이고 눌러 바로 조직 화면으로 간다.
 * 있으면 아래 꺾쇠이고 눌러 드롭다운을 연다: 이 조직부터 위로 상위 조직까지의 사슬이고 고르면 그 조직 화면으로 간다.
 * 서버는 단계 수를 막지 않으므로(조직 API "상위 조직") 사슬을 자르지 않는다
 */
export function OrganizationLine({
  organization,
}: {
  organization: OrganizationSummary & { ancestors: OrganizationSummary[] };
}) {
  const { ancestors } = organization;
  const name = (
    <Text as="span" variant="body" className="min-w-0 truncate">
      {organization.name}
    </Text>
  );
  if (ancestors.length === 0)
    return (
      <Link
        href={hrefOf(organization.id)}
        onNavigate={() => startNavigation(hrefOf(organization.id))}
        className={LINE}
      >
        <Icon name="group" />
        {name}
        <Icon name="chevronRight" />
      </Link>
    );
  const chain = [
    { ...organization, label: '조직' },
    ...[...ancestors].reverse().map((a) => ({ ...a, label: '상위 조직' })),
  ];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={LINE}
        aria-label={`${organization.name}, 상위 조직 보기`}
      >
        <Icon name="group" />
        {name}
        <Icon name="chevronDown" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {chain.map((item) => (
          <DropdownMenuItem key={item.id} asChild>
            <Link
              href={hrefOf(item.id)}
              onNavigate={() => startNavigation(hrefOf(item.id))}
            >
              <Avatar
                size="mark"
                src={organizationLogoOf(item)}
                fallback={item.initial}
              />
              <span className="min-w-0 flex-1 truncate">{item.name}</span>
              <Text as="small" variant="caption" tone="muted">
                {item.label}
              </Text>
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
