import type { Metadata } from 'next';
import { ProjectPage } from '@/views/project';

export const metadata: Metadata = { title: '프로젝트' };

// 프로젝트 상세(웹 주소 /projects/{id}, API GET /v1/projects/{id}). 로그인해야 부를 수 있어 화면(브라우저)에서 불러온다
export default async function Page({ params }: PageProps<'/projects/[id]'>) {
  return <ProjectPage id={(await params).id} />;
}
