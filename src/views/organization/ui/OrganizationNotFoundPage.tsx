'use client';

import Link from 'next/link';
import { Button, Empty, EmptyHeader, EmptyTitle } from '@dearby/design-system';
import { startNavigation } from '@/shared/lib';
import { LoadError } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

/** 없는 조직 주소(없는 id, UUID가 아닌 id) */
export function OrganizationNotFoundPage() {
  return (
    <AppShell title="조직" active="home">
      <Empty>
        <EmptyHeader>
          <EmptyTitle>조직을 찾을 수 없어요</EmptyTitle>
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

/** 조직 API가 실패했을 때(연결 실패 · 5xx). 다시 시도하면 서버 컴포넌트를 다시 불러 그린다 */
export function OrganizationError({ retry }: { retry: () => void }) {
  return (
    <AppShell title="조직" active="home">
      <LoadError message="조직을 불러오지 못했어요" onRetry={retry} />
    </AppShell>
  );
}
