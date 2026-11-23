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
  // 옛 명함 주소를 새 주소로(2026-11-17 계약 "QR 교환": 명함 탭을 QR · 연락처로 나눴다, docs/flows/cards.md "주소").
  // 앱 · 알림 · 이력에 남은 옛 주소가 계속 열리게 둔다. 구조가 또 바뀔 수 있어 브라우저가 오래 기억하는 308이 아니라 307로 넘긴다.
  // 주소의 조각(#)은 브라우저가 넘긴 주소에 그대로 붙인다
  async redirects() {
    return [
      { source: '/cards/mine', destination: '/qr', permanent: false },
      { source: '/cards/manage', destination: '/cards', permanent: false },
      {
        source: '/cards/manage/:id',
        destination: '/cards/:id',
        permanent: false,
      },
      {
        source: '/cards/received/:id',
        destination: '/contacts/:id',
        permanent: false,
      },
      { source: '/cards/received', destination: '/contacts', permanent: false },
    ];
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
            // 위치는 이 사이트 자신에게만 연다: 발견의 "내 주변"(지역으로 찾기)이 브라우저 위치를 쓴다.
            // geolocation=()이면 브라우저가 권한을 묻지도 않고 바로 거절해 "내 주변"이 늘 실패한다
            value: 'camera=(), microphone=(), geolocation=(self)',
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
      // 소속 인증 링크도 같다(서버 #264, 앱과 같은 주소)
      {
        source: '/verify-affiliation',
        headers: [
          { key: 'Referrer-Policy', value: 'strict-origin' },
          { key: 'Cache-Control', value: 'no-store' },
        ],
      },
    ];
  },
};

export default nextConfig;
