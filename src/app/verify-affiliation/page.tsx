import type { Metadata } from 'next';
import { VerifyEmailPage } from '@/views/verify-email';

// 소속 인증(서버 #264)의 Firebase 이메일 링크가 돌아오는 주소(/verify-affiliation?organizationId=…&apiKey=…&oobCode=…).
// iOS · Android도 같은 주소로 보내고 앱 링크로 받는다(앱이 없는 브라우저에서 열리면 이 페이지가 인증을 마친다).
// 프로필 이메일 인증(/verify-email)과 같은 화면이고, 조직 id는 웹이 보낸 링크의 organizationId 쿼리 또는 이 브라우저에 남긴 보낸 기록에서 읽는다.
// 쿼리는 브라우저에서만 읽고 바로 지운다(정적 페이지)
export const metadata: Metadata = {
  title: '소속 인증 · Dearby',
  robots: { index: false, follow: false },
};

export default function Page() {
  return <VerifyEmailPage affiliation />;
}
