'use client';

import { cardActivitySubtitle, useHeldProfile } from '@/entities/card';
import { ActivityHistory } from '@/entities/participation';
import { startNavigation } from '@/shared/lib';

/**
 * 다른 사람 프로필의 활동 이력: 로그인했고 그 사람에게서 받은(거두지 않은) 명함에 활동이 담겼으면 "참여 중인 활동" · "지난 활동".
 * 공개 프로필에는 활동이 없다(서버 participation.md "공개 범위"). 수료면 "수료"(#266), 본인이 남긴 기록은 "본인이 기록함"
 */
export function HeldActivities({ handle }: { handle: string }) {
  const { data } = useHeldProfile(handle);
  if (!data) return null;
  const items = (list: typeof data.pastActivities) =>
    (list ?? []).map((item) => ({
      id: item.activity.id,
      name: item.activity.name,
      subtitle: cardActivitySubtitle(item),
    }));
  return (
    <ActivityHistory
      groups={[
        { title: '참여 중인 활동', items: items(data.participatingActivities) },
        { title: '지난 활동', items: items(data.pastActivities) },
      ]}
      onNavigate={startNavigation}
    />
  );
}
