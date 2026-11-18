import type { Metadata } from 'next';
import { EditCardPage } from '@/views/cards';

export const metadata: Metadata = { title: '명함' };

// 명함 고치기(/cards/{명함 id}). 로그인해야 열리고 데이터는 화면에서 불러온다. 옛 주소 /cards/manage/{id}는 next.config.ts가 여기로 넘긴다
export default async function Page({ params }: PageProps<'/cards/[id]'>) {
  return <EditCardPage id={(await params).id} />;
}
