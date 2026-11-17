import { personalSubtitle, type HistoryItem } from '@/entities/participation';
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

/**
 * 받은 활동 기록 한 줄을 이력 줄로: 활동은 이름과 활동 화면으로 가는 id, 개인 기록(kind PERSONAL, 지난 활동 추가)은 적은 이름과
 * "종류 · 기간 · 본인이 기록함"을 링크 없이
 */
export function cardActivityItem(item: CardActivity): HistoryItem {
  const { activity, personal } = item;
  if (activity)
    return {
      key: activity.id,
      id: activity.id,
      name: activity.name,
      subtitle: cardActivitySubtitle(item),
    };
  return {
    key: personal?.id ?? 'personal',
    id: null,
    name: personal?.name ?? '지난 활동',
    subtitle: [
      personal && personalSubtitle(personal),
      (item.completion ?? personal?.completed) && '수료',
      '본인이 기록함',
    ]
      .filter(Boolean)
      .join(' · '),
  };
}
