import { TeamPage } from '@/views/team';

// 활동의 내 팀(/activities/{id}/team). 로그인한 사람의 토큰으로 브라우저에서 받는다
export default async function Page({
  params,
}: PageProps<'/activities/[id]/team'>) {
  return <TeamPage id={(await params).id} />;
}
