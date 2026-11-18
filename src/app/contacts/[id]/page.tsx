import type { Metadata } from 'next';
import { ReceivedCardPage } from '@/views/cards';

export const metadata: Metadata = { title: '받은 명함' };

// 받은 명함(/contacts/{건넨 기록 id}). 로그인해야 열리고 데이터는 화면에서 불러온다. 옛 주소 /cards/received/{id}는 next.config.ts가 여기로 넘긴다
export default async function Page({ params }: PageProps<'/contacts/[id]'>) {
  return <ReceivedCardPage id={(await params).id} />;
}
