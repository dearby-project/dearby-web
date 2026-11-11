import type { NextConfig } from 'next';

// API 서버 주소(/v1 앞까지). rewrites는 next dev·next build가 시작할 때 읽는다.
const apiOrigin = (process.env.API_ORIGIN ?? 'http://localhost:8080').replace(
  /\/$/,
  '',
);

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // 브라우저는 같은 주소의 /v1을 부르고 Next가 API로 넘긴다. 같은 출처라 CORS가 필요 없다.
  async rewrites() {
    return [{ source: '/v1/:path*', destination: `${apiOrigin}/v1/:path*` }];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // 구글 로그인 버튼(GIS)이 출처를 확인할 수 있게 다른 사이트에는 출처만 보낸다(구글 권장 값, 브라우저 기본값)
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
      // Firebase 이메일 링크(?oobCode=…)가 주소에 있는 페이지(뒤에 둔 규칙이 위 전역 값을 덮는다): 어느 요청에도 경로 · 쿼리를 Referer에 싣지 않는다.
      // 출처만 싣는 strict-origin이다: no-referrer면 Referer를 지켜 보는 Firebase API 키의 웹사이트 제한 · 구글 로그인(GIS)의 출처 확인과 어긋날 수 있다
      {
        source: '/verify-email',
        headers: [
          { key: 'Referrer-Policy', value: 'strict-origin' },
          { key: 'Cache-Control', value: 'no-store' },
        ],
      },
    ];
  },
};

export default nextConfig;
