import type { Metadata } from 'next';

// Firebase 이메일 인증 링크가 돌아오는 주소(/verify-email?apiKey=…&oobCode=…). 서버 컴포넌트로 두고 Firebase를 쓰는 부분만 잎 클라이언트 컴포넌트다.
// 주소의 쿼리(oobCode)는 브라우저에서만 읽고 읽자마자 주소에서 지운다(searchParams를 받지 않는 정적 페이지). 검색에는 싣지 않는다.
// Referer에 경로 · 쿼리가 실리지 않게 하는 헤더(strict-origin, no-store)는 next.config.ts에 있다
export const metadata: Metadata = {
  title: '이메일 인증 · Dearby',
  robots: { index: false, follow: false },
};

export { VerifyEmailPage as default } from '@/views/verify-email';
