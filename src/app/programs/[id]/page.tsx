import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getProgram } from '@/entities/program';
import { ProgramPage } from '@/views/program';

// 프로그램 화면(웹 주소 /programs/{id}, API GET /v1/programs/{id}). 서버에서 불러 없는 id(UUID가 아닌 id 포함)는 404로 보내고
// 제목을 넣는다. 메타데이터와 페이지가 같은 주소를 불러 Next가 요청 하나로 합친다. loading.tsx를 두지 않는다(없는 id가 200으로 나가지 않게)
export async function generateMetadata({
  params,
}: PageProps<'/programs/[id]'>): Promise<Metadata> {
  const program = await getProgram((await params).id);
  if (!program) return { title: '프로그램을 찾을 수 없어요 · Dearby' };
  return {
    title: `${program.name} · Dearby`,
    description: program.description ?? undefined,
  };
}

export default async function Page({ params }: PageProps<'/programs/[id]'>) {
  const program = await getProgram((await params).id);
  if (!program) notFound();
  return <ProgramPage program={program} />;
}
