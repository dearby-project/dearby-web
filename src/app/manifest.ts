import type { MetadataRoute } from 'next';

// 홈 화면 · 설치 아이콘용 매니페스트. 색은 디자인 시스템 라이트 바탕(--background)이다.
// 화면 머리가 바탕색이라 창 머리(theme_color)도 같은 색으로 둔다. 매니페스트는 색을 하나만 받아 다크는 따로 주지 못한다
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Dearby',
    theme_color: '#ffffff',
    background_color: '#ffffff',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      // 모서리 없는 정사각: OS가 모양을 깎는 자리(Android 적응형 아이콘)
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
