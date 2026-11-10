'use client';

import { ActivityRow, RowList, Wordmark } from '@dearby/design-system';
import { ACTIVITIES } from '@dearby/design-system/data';
import { AppShell } from '@/widgets/app-shell';

/** 처음 화면: 디자인 시스템 홈 시안(폰 홈의 한 열 RowList)을 예시 데이터로 그린다. 제목 자리에는 워드마크(디자인 시스템 Wordmark, SVG 그림)를 둔다. */
export function HomePage() {
  return (
    <AppShell active="home" title={<Wordmark />}>
      <RowList>
        {ACTIVITIES.map((activity) => (
          <ActivityRow key={activity.id} a={activity} />
        ))}
      </RowList>
    </AppShell>
  );
}
