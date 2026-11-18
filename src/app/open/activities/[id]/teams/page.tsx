import type { Metadata } from 'next';
import { ManageTeamsPage } from '@/views/manage-teams';

export const metadata: Metadata = { title: '팀 나누기' };

// 호스트의 팀 나누기(/open/activities/{id}/teams). 운영하는 사람의 토큰으로 받아 브라우저에서 불러온다
export default async function Page({
  params,
}: PageProps<'/open/activities/[id]/teams'>) {
  return <ManageTeamsPage id={(await params).id} />;
}
