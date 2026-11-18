import type { Metadata } from 'next';
import { PeoplePage } from '@/views/people';

export const metadata: Metadata = { title: '참가자' };

// 활동의 참가자 목록(/activities/{id}/people). 확정된 참가자의 토큰으로 브라우저에서 받는다
export default async function Page({
  params,
}: PageProps<'/activities/[id]/people'>) {
  return <PeoplePage id={(await params).id} />;
}
