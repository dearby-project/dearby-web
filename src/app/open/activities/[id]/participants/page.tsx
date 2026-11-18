import type { Metadata } from 'next';
import { ParticipantsPage } from '@/views/participants';

export const metadata: Metadata = { title: '참여자' };

// 개설자의 참여자 화면(/open/activities/{id}/participants). 운영하는 사람의 토큰으로 받아 브라우저에서 불러온다
export default async function Page({
  params,
}: PageProps<'/open/activities/[id]/participants'>) {
  return <ParticipantsPage id={(await params).id} />;
}
