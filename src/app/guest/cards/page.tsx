import type { Metadata } from 'next';
import { GuestCardsPage } from '@/views/cards';

// 게스트가 받아 둔 명함 목록(/guest/cards). 로그인 없이 열리고 데이터는 화면이 같은 출처의 /api/guest로 받는다. 검색에 싣지 않는다
export const metadata: Metadata = {
  title: '받아 둔 명함 · Dearby',
  robots: { index: false, follow: false },
};

export default function Page() {
  return <GuestCardsPage />;
}
