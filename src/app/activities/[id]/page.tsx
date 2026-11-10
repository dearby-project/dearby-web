import { ActivityPage } from '@/views/activity';

// 활동 상세(웹 주소 /activities/{id}, 디자인 시스템 ActivityRow의 링크 주소). 서버에 활동 API가 없어 예시 데이터로 그린다(#83)
export default async function Page({ params }: PageProps<'/activities/[id]'>) {
  return <ActivityPage id={(await params).id} />;
}
