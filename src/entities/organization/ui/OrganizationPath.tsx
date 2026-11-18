'use client';

import { Fragment } from 'react';
import Link from 'next/link';
import { Icon } from '@dearby/design-system';
import type { OrganizationSummary } from '@/entities/program';
import { startNavigation } from '@/shared/lib';

/**
 * 조직 화면의 경로 줄(시안 ⑦): 최상위부터 현재 조직까지. 상위 조직은 청록 글자의 링크, 현재 조직은 굵은 글씨다.
 * 긴 사슬은 자르지 않고 줄바꿈한다
 */
export function OrganizationPath({
  ancestors,
  name,
}: {
  ancestors: OrganizationSummary[];
  name: string;
}) {
  return (
    <nav aria-label="조직 경로" className="mt-1.5">
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-body [&_svg]:size-[15px] [&_svg]:text-muted-foreground">
        <li aria-hidden className="flex">
          <Icon name="group" />
        </li>
        {ancestors.map((ancestor) => (
          <Fragment key={ancestor.id}>
            <li>
              <Link
                href={`/organizations/${ancestor.id}`}
                onNavigate={() =>
                  startNavigation(`/organizations/${ancestor.id}`)
                }
                className="text-accent-foreground"
              >
                {ancestor.name}
              </Link>
            </li>
            <li aria-hidden className="flex [&_svg]:size-3">
              <Icon name="chevronRight" />
            </li>
          </Fragment>
        ))}
        <li aria-current="page" className="font-semibold">
          {name}
        </li>
      </ol>
    </nav>
  );
}
