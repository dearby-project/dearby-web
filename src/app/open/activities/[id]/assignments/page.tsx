import type { Metadata } from 'next';
import { ManageAssignmentsPage } from '@/views/manage-assignments';

export const metadata: Metadata = { title: '챕터와 과제' };

// 호스트의 챕터와 과제(/open/activities/{id}/assignments). 호스트의 토큰으로 브라우저에서 받는다
export default async function Page({
  params,
}: PageProps<'/open/activities/[id]/assignments'>) {
  return <ManageAssignmentsPage id={(await params).id} />;
}
