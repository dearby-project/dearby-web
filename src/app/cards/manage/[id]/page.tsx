import { EditCardPage } from '@/views/cards';

// 명함 고치기(/cards/manage/{명함 id}). 로그인해야 열리고 데이터는 화면에서 불러온다
export default async function Page({
  params,
}: PageProps<'/cards/manage/[id]'>) {
  return <EditCardPage id={(await params).id} />;
}
