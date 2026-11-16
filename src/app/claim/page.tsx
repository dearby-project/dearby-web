import type { Metadata } from 'next';
import { ClaimPage } from '@/views/cards';

// 이어받기(/claim#이관 코드): 앱 링크. 앱이 없어 웹이 열렸을 때 안내한다. 코드는 주소의 조각이라 이 서버로 오지 않는다. 검색에 싣지 않는다
export const metadata: Metadata = {
  title: '앱에서 이어받기 · Dearby',
  robots: { index: false, follow: false },
};

export default function Page() {
  return <ClaimPage />;
}
