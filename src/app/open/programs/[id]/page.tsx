import type { Metadata } from 'next';
import { EditProgramPage } from '@/views/program-form';

export const metadata: Metadata = { title: '프로그램 수정' };

// 프로그램 수정(/open/programs/{id}). 운영하는 사람의 토큰으로 받아야 해서 브라우저에서 불러온다
export default async function Page({
  params,
}: PageProps<'/open/programs/[id]'>) {
  return <EditProgramPage id={(await params).id} />;
}
