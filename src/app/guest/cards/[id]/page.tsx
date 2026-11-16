import type { Metadata } from 'next';
import { GuestCardPage } from '@/views/cards';

// 게스트의 받은 명함(/guest/cards/{건넨 기록 id}). 회원의 받은 명함(/cards/received/{id})과 겹치지 않게 따로 둔다. 검색에 싣지 않는다
export const metadata: Metadata = {
  title: '받은 명함 · Dearby',
  robots: { index: false, follow: false },
};

export default async function Page({ params }: PageProps<'/guest/cards/[id]'>) {
  return <GuestCardPage id={(await params).id} />;
}
