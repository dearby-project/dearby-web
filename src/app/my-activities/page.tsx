import type { Metadata } from 'next';
import { MyActivitiesPage } from '@/views/my-activities';

export const metadata: Metadata = { title: '내 활동' };

// ?past=requests는 "지난 활동 추가" 시트를 연 채로 연다(지난 활동 등록 요청의 결과 알림이 누르면 내 등록 요청 목록으로 온다)
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ past?: string }>;
}) {
  const { past } = await searchParams;
  return <MyActivitiesPage openPast={past === 'requests'} />;
}
