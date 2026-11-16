import { ReceivedCardPage } from '@/views/cards';

// 받은 명함(/cards/received/{건넨 기록 id}). 로그인해야 열리고 데이터는 화면에서 불러온다
export default async function Page({
  params,
}: PageProps<'/cards/received/[id]'>) {
  return <ReceivedCardPage id={(await params).id} />;
}
