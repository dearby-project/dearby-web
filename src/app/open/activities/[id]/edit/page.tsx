import type { Metadata } from 'next';
import { EditActivityPage } from '@/views/activity-form';

export const metadata: Metadata = { title: '활동 고치기' };

// 활동 고치기(/open/activities/{id}/edit, PUT 전체 바꾸기). 호스트의 토큰으로 브라우저에서 받는다
export default async function Page({
  params,
}: PageProps<'/open/activities/[id]/edit'>) {
  return <EditActivityPage id={(await params).id} />;
}
