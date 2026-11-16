import type { CardActivity } from '../model/types';

/**
 * 명함으로 받은 활동 기록 한 줄의 보조 글: 수료면 "수료"(서버 #266 completion), 본인이 남긴 기록(참가 또는 수료)이면 "본인이 기록함".
 * 내 프로필의 활동 이력(historySubtitle)과 같은 낱말이다. 없으면 undefined
 */
export function cardActivitySubtitle({
  selfRecorded,
  completion,
}: CardActivity) {
  return (
    [
      completion && '수료',
      (selfRecorded || completion?.recordedBy === 'SELF') && '본인이 기록함',
    ]
      .filter(Boolean)
      .join(' · ') || undefined
  );
}
