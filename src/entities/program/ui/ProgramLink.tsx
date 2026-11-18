'use client';

import Link from 'next/link';
import { HostLine, Icon } from '@dearby/design-system';
import { startNavigation } from '@/shared/lib';
import { hostOf } from '../lib/look';
import type { Program } from '../model/types';

/** 활동 상세 머리의 "조직 · 프로그램 ›" 줄(시안 ③). 누르면 프로그램 화면 */
export function ProgramLink({ program }: { program: Program }) {
  const href = `/programs/${program.id}`;
  return (
    <Link
      href={href}
      onNavigate={() => startNavigation(href)}
      className="relative touch-target flex min-w-0 items-center gap-1 rounded-sm"
    >
      <HostLine {...hostOf(program)} className="min-w-0" />
      <Icon
        name="chevronRight"
        className="size-3.5 shrink-0 text-muted-foreground"
      />
    </Link>
  );
}
