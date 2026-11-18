import type { Metadata } from 'next';
import { QuestionsPage } from '@/views/questions';

export const metadata: Metadata = { title: '지원서 질문' };

// 지원서 질문 편집(/open/activities/{id}/questions). 활동을 고칠 수 있는 사람의 토큰으로 브라우저에서 받고 저장한다
export default async function Page({
  params,
}: PageProps<'/open/activities/[id]/questions'>) {
  return <QuestionsPage id={(await params).id} />;
}
