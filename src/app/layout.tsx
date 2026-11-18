import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { ThemeModeScript } from '@/features/theme-mode';
import { Providers } from './providers';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Dearby', template: '%s · Dearby' },
};

// iOS가 아래 안전 영역(env(safe-area-inset-bottom))을 알려 주게 한다. 떠 있는 탭 막대의 아래 위치와 내용 아래 여백이 쓴다
export const viewport: Viewport = { viewportFit: 'cover' };

export default function RootLayout({ children }: { children: ReactNode }) {
  // 첫 그림 전 스크립트가 <html>에 .dk를 붙이니 서버 HTML과 class가 다를 수 있다
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <ThemeModeScript />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
