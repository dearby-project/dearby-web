import type { Metadata } from 'next';
import { ExchangePage } from '@/views/cards';

// 명함 교환(/x#코드): QR에 넣는 주소다. 코드는 주소의 조각이라 이 서버로 오지 않는다. 검색에 싣지 않는다
export const metadata: Metadata = {
  title: '명함 교환 · Dearby',
  robots: { index: false, follow: false },
};

export default function Page() {
  return <ExchangePage />;
}
