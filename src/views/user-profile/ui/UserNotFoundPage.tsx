'use client';

import Link from 'next/link';
import { Button, Empty, EmptyHeader, EmptyTitle } from '@dearby/design-system';
import { startNavigation } from '@/shared/lib';
import { AppShell } from '@/widgets/app-shell';

/** 없는 핸들(만들지 않았거나 바뀌기 전의 옛 핸들, 지운 계정)의 프로필 주소 */
export function UserNotFoundPage() {
  return (
    <AppShell title="프로필">
      <Empty>
        <EmptyHeader>
          <EmptyTitle>프로필을 찾을 수 없어요</EmptyTitle>
        </EmptyHeader>
        <Button asChild variant="mint">
          <Link href="/" onNavigate={() => startNavigation('/')}>
            홈으로
          </Link>
        </Button>
      </Empty>
    </AppShell>
  );
}
