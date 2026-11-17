'use client';

import Link from 'next/link';
import { Button, Empty, EmptyHeader, EmptyTitle } from '@dearby/design-system';
import { startNavigation } from '@/shared/lib';
import { AppShell } from '@/widgets/app-shell';

/**
 * 없는 주소(루트 not-found). 이 파일이 없으면 Next의 기본 404가 나오는데 그 화면은 브라우저 기본 글꼴(system-ui)로 그려져
 * 모든 글자는 Pretendard라는 결정(2026-11-17)에 어긋난다
 */
export function NotFoundPage() {
  return (
    <AppShell title="Dearby" active="home">
      <Empty>
        <EmptyHeader>
          <EmptyTitle>페이지를 찾을 수 없어요</EmptyTitle>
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
