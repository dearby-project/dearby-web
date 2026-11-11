'use client';

import Link from 'next/link';
import { Button, Empty, EmptyHeader, EmptyTitle } from '@dearby/design-system';
import { startNavigation } from '@/shared/lib';
import { LoadError } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

/** 없는 프로그램 주소(없는 id, UUID가 아닌 id) */
export function ProgramNotFoundPage() {
  return (
    <AppShell title="프로그램" active="home">
      <Empty>
        <EmptyHeader>
          <EmptyTitle>프로그램을 찾을 수 없어요</EmptyTitle>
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

/** 프로그램 API가 실패했을 때(연결 실패 · 5xx). 다시 시도하면 서버 컴포넌트를 다시 불러 그린다 */
export function ProgramError({ retry }: { retry: () => void }) {
  return (
    <AppShell title="프로그램" active="home">
      <LoadError message="프로그램을 불러오지 못했어요" onRetry={retry} />
    </AppShell>
  );
}
