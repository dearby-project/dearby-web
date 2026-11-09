'use client';

import { ActivityRow, RowList } from '@dearby/design-system';
import { ACTIVITIES } from '@dearby/design-system/data';
import { AppShell } from '@/widgets/app-shell';

/** 처음 화면: 디자인 시스템 홈 시안(폰 홈의 한 열 RowList)을 예시 데이터로 그린다. */
export function HomePage() {
  return (
    <AppShell active="home" title="홈">
      <RowList>
        {ACTIVITIES.map((activity) => (
          <ActivityRow key={activity.id} a={activity} />
        ))}
      </RowList>
    </AppShell>
  );
}
