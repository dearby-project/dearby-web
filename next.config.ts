import type { NextConfig } from "next";

// API 서버 주소(/v1 앞까지). rewrites는 next dev·next build가 시작할 때 읽는다.
const apiOrigin = (process.env.API_ORIGIN ?? "http://localhost:8080").replace(/\/$/, "");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // 브라우저는 같은 주소의 /v1을 부르고 Next가 API로 넘긴다. 같은 출처라 CORS가 필요 없다.
  async rewrites() {
    return [{ source: "/v1/:path*", destination: `${apiOrigin}/v1/:path*` }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
