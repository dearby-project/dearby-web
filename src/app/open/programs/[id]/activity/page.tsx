import { ActivityFormPage } from '@/views/activity-form';

// 활동(회차) 만들기(/open/programs/{id}/activity). 새 회차 열기의 복제는 ?from={활동 id}, 정원도 옮기면 &with=capacity
export default async function Page({
  params,
  searchParams,
}: PageProps<'/open/programs/[id]/activity'>) {
  const [{ id }, { from, with: copy }] = await Promise.all([
    params,
    searchParams,
  ]);
  return (
    <ActivityFormPage
      programId={id}
      from={typeof from === 'string' ? from : undefined}
      withCapacity={copy === 'capacity'}
    />
  );
}
