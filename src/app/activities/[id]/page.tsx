import { ActivityPage } from '@/views/activity';

// 활동 상세(웹 주소 /activities/{id}, 디자인 시스템 ActivityRow의 링크 주소). 화면이 서버의 활동 API로 그린다(#103)
export default async function Page({ params }: PageProps<'/activities/[id]'>) {
  return <ActivityPage id={(await params).id} />;
}
