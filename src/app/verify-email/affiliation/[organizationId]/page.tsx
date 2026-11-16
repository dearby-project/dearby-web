import type { Metadata } from 'next';
import { VerifyEmailPage } from '@/views/verify-email';

// 소속 인증(서버 #264)의 Firebase 이메일 링크가 돌아오는 주소(/verify-email/affiliation/{조직 id}?apiKey=…&oobCode=…).
// 프로필 이메일 인증(/verify-email)과 같은 페이지이고 조직 id만 경로로 받는다(쿼리는 브라우저에서 읽고 바로 지운다)
export const metadata: Metadata = {
  title: '소속 인증 · Dearby',
  robots: { index: false, follow: false },
};

export default async function Page({
  params,
}: PageProps<'/verify-email/affiliation/[organizationId]'>) {
  return <VerifyEmailPage organizationId={(await params).organizationId} />;
}
