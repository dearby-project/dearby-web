import type { Metadata } from 'next';
import { ManageSchedulePage } from '@/views/manage-schedule';

export const metadata: Metadata = { title: '일정 바꾸기' };

// 호스트의 일정 바꾸기(/open/activities/{id}/schedule): 쉬는 날 · 회차 예외 · 보강. 호스트의 토큰으로 브라우저에서 받는다
export default async function Page({
  params,
}: PageProps<'/open/activities/[id]/schedule'>) {
  return <ManageSchedulePage id={(await params).id} />;
}
