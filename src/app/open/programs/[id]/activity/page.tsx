import type { Metadata } from 'next';
import { ActivityFormPage } from '@/views/activity-form';

export const metadata: Metadata = { title: '활동 만들기' };

// 활동(회차) 만들기(/open/programs/{id}/activity). 새 회차 열기의 복제는 ?from={활동 id}, 옮길 항목은 &with=schedules,capacity
export default async function Page({
  params,
  searchParams,
}: PageProps<'/open/programs/[id]/activity'>) {
  const [{ id }, { from, with: copy }] = await Promise.all([
    params,
    searchParams,
  ]);
  const copied = typeof copy === 'string' ? copy.split(',') : [];
  return (
    <ActivityFormPage
      programId={id}
      from={typeof from === 'string' ? from : undefined}
      include={{
        schedules: copied.includes('schedules'),
        capacity: copied.includes('capacity'),
      }}
    />
  );
}
