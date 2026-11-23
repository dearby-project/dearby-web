import { Suspense } from 'react';
import type { Metadata } from 'next';
import { DiscoverRegionPage } from '@/views/discover-region';

export const metadata: Metadata = { title: '지역으로 찾기' };

// 조건별 활동 목록(웹 주소 /discover/region?near=1 · online=1 · region=서울&city=서울 관악구 · org=조직id). 조건은 주소에 실려 뒤로 가기와 공유가 된다
export default function Page() {
  return (
    <Suspense>
      <DiscoverRegionPage />
    </Suspense>
  );
}
