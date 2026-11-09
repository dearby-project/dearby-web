'use client';

import { ActivityRow, TwoColumnList } from '@dearby/design-system';
import { ACTIVITIES } from '@dearby/design-system/data';
import { AppShell } from '@/widgets/app-shell';

/** 처음 화면: 디자인 시스템 홈 시안(TwoColumnList)을 예시 데이터로 그린다. */
export function HomePage() {
  return (
    <AppShell active="home" title="홈">
      <TwoColumnList>
        <TwoColumnList.Items>
          {ACTIVITIES.map((activity) => (
            <ActivityRow key={activity.id} a={activity} />
          ))}
        </TwoColumnList.Items>
      </TwoColumnList>
    </AppShell>
  );
}
