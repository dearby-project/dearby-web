import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ThemeModeScript } from '@/features/theme-mode';
import { Providers } from './providers';
import './globals.css';

export const metadata: Metadata = { title: 'Dearby' };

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
