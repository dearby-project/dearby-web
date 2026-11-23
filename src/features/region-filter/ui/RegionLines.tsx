'use client';

import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { RowList, type Activity } from '@dearby/design-system';
import {
  bundlesOf,
  discoverLineRow,
  FeedRow,
  prefetchActivity,
  type DiscoverItem,
} from '@/entities/activity';
import { openLogin } from '@/features/auth';
import { SeriesFollowButton } from '@/features/follow';
import { RecruitmentAlertButton } from '@/features/recruitment-alert';
import { startNavigation } from '@/shared/lib';

/**
 * 지역 조건에 맞는 활동의 줄(발견의 다른 목록과 같은 한 줄: 계약 "한 줄의 단위"). 반경으로 걸렀으면 장소 줄 끝에 거리가 붙고(distanceKm),
 * 모집 예정인 줄에는 "열리면 알림", 지난 시리즈의 줄에는 "시리즈 팔로우"가 붙는다. 줄을 누르면 대표 회차의 활동 화면으로 간다
 */
export function RegionLines({
  lines,
  nowMin,
}: {
  lines: DiscoverItem[];
  nowMin: number;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const select = (row: Activity) => {
    prefetchActivity(queryClient, row.id);
    const href = `/activities/${row.id}`;
    startNavigation(href);
    router.push(href);
  };
  return (
    <RowList>
      {lines.map((line) => (
        <FeedRow
          key={line.id}
          row={discoverLineRow(line, nowMin)}
          bundles={bundlesOf(line)}
          onSelect={select}
          action={
            line.recruitmentStatus === 'UPCOMING' ? (
              <RecruitmentAlertButton
                activityId={line.id}
                name={line.name}
                alerted={line.recruitmentAlert}
                onSignIn={() => openLogin()}
              />
            ) : line.recruitmentStatus === 'CLOSED' ? (
              <SeriesFollowButton
                programId={line.program.id}
                name={line.program.name}
              />
            ) : null
          }
        />
      ))}
    </RowList>
  );
}
