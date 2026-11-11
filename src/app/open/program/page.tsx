import { NewProgramPage } from '@/views/program-form';

// 프로그램 · 이벤트 만들기(/open/program, 이벤트는 ?mode=EVENT). 고른 목록은 종류 선택지를 거르는 데만 쓴다(mode는 서버가 종류로 정한다)
export default async function Page({
  searchParams,
}: PageProps<'/open/program'>) {
  const { mode } = await searchParams;
  return <NewProgramPage mode={mode === 'EVENT' ? 'EVENT' : 'PROGRAM'} />;
}
