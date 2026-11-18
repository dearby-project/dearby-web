import type { Metadata } from 'next';
import { ActivityTimetablePage } from '@/views/timetable';

export const metadata: Metadata = { title: '시간표' };

// 활동의 시간표(/activities/{id}/timetable). 담은 것 · 접속 링크가 사람마다 달라 브라우저에서 받는다
export default async function Page({
  params,
}: PageProps<'/activities/[id]/timetable'>) {
  return <ActivityTimetablePage id={(await params).id} />;
}
