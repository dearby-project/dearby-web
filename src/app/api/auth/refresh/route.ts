import type { NextRequest } from 'next/server';
import {
  callApi,
  clearSessionCookies,
  isSameOrigin,
  passThrough,
  problem,
  providerOf,
  refreshTokenOf,
  sessionResponse,
  unreachable,
} from '../bff';

// 쿠키의 refresh token으로 새 쌍을 받는다(서버가 회전). 401이면 쿠키를 지우고, 서버 오류·연결 실패면 쿠키를 남긴다
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request))
    return problem(403, '이 화면에서 보낸 요청이 아니에요');
  const refreshToken = refreshTokenOf(request);
  if (!refreshToken) return problem(401, '로그인이 필요해요');

  const upstream = await callApi('/v1/auth/refresh', { refreshToken });
  if (!upstream) return unreachable();
  if (upstream.ok) return sessionResponse(upstream, providerOf(request));
  const response = await passThrough(upstream);
  return upstream.status === 401 ? clearSessionCookies(response) : response;
}
