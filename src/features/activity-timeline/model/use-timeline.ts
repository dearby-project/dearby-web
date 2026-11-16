'use client';

import { useState } from 'react';
import { useActivityTimeline } from '@/entities/activity';
import { useSession } from '@/entities/session';
import { readRememberedTracks, rememberTracks } from './remembered-tracks';

/**
 * 활동 상세의 타임라인과 트랙 고르기(계약 "트랙을 골라야 일정이 보입니다").
 * - 이 화면에서 고른 트랙이 있으면 그것으로 받는다(고르면 기기에 기억한다)
 * - 로그인했으면 먼저 내 참가 기록의 구분으로 받는다(지원자에게는 지원한 트랙이 골라져 있다). 담지 않은 활동이면 기기에 기억한 트랙으로 다시 받는다
 * - 로그인하지 않았으면 기기에 기억한 트랙으로 받는다
 * 로그인 상태를 되찾는 동안에는 받지 않는다(두 번 받지 않게). timeline이 null이면 서버에 타임라인이 없는 것이다(지금의 일정 묶음으로 되돌아간다)
 */
export function useTimeline(activityId: string) {
  const status = useSession((state) => state.status);
  const [picked, setPicked] = useState<string[] | null>(null);
  const [remembered] = useState(() =>
    typeof window === 'undefined' ? null : readRememberedTracks(activityId),
  );
  const signedIn = status === 'signedIn';
  const first = useActivityTimeline(
    activityId,
    picked ?? (signedIn ? undefined : (remembered ?? undefined)),
    { enabled: status !== 'loading' },
  );
  // 로그인했지만 담지 않은 활동: 내 구분이 없으니 기기에 기억한 트랙으로 본다
  const fallBack =
    signedIn &&
    picked === null &&
    remembered !== null &&
    first.data != null &&
    first.data.trackChoice.myTrackIds === null;
  const second = useActivityTimeline(activityId, remembered ?? undefined, {
    enabled: fallBack,
  });
  const query = fallBack ? second : first;
  return {
    timeline: query.data,
    loading: status === 'loading' || query.isPending,
    failed: query.isError,
    retry: () => void query.refetch(),
    pick: (trackIds: string[]) => {
      rememberTracks(activityId, trackIds);
      setPicked(trackIds);
    },
  };
}
