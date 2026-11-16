'use client';

import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import type { Activity } from '@dearby/design-system';
import { prefetchActivity } from '@/entities/activity';
import { cameFromApp, startNavigation } from '@/shared/lib';
import { AppShell } from '@/widgets/app-shell';
import { FeedSection } from './sections';

/**
 * 지원할 수 있는 활동의 전체 목록(/activities, 계약 "홈의 오늘과 내 활동"의 "모두"): 홈의 같은 묶음을 끝까지 이어 받는다
 * (마감이 가까운 순, 날짜 소제목, "활동 더 보기"). 행을 누르면 활동 화면으로 간다. 로그인하지 않아도 열린다
 */
export function OpenActivitiesPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const go = (href: string) => {
    startNavigation(href);
    router.push(href);
  };
  const select = (row: Activity) => {
    prefetchActivity(queryClient, row.id);
    go(`/activities/${row.id}`);
  };
  return (
    <AppShell
      active="home"
      title="지원할 수 있는 활동"
      // 홈에서 왔으면 보던 자리로 돌아가고, 주소로 바로 열었으면 홈으로 간다
      back={{ onClick: () => (cameFromApp() ? router.back() : go('/')) }}
    >
      <div className="pt-2">
        <FeedSection
          id="open-activities"
          title="지원할 수 있는 활동"
          sub="마감이 가까운 순"
          status="OPEN"
          empty="아직 모집 중인 활동이 없어요"
          onSelect={select}
        />
      </div>
    </AppShell>
  );
}
