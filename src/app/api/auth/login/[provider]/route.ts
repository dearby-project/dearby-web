import type { NextRequest } from 'next/server';
import {
  callApi,
  isSameOrigin,
  passThrough,
  problem,
  sessionResponse,
  unreachable,
} from '../../bff';

// 제공자 증표를 서버 로그인(POST /v1/auth/{provider})으로 넘긴다. 본문 모양은 서버가 확인한다(docs/api/auth.md)
const PROVIDERS = new Set(['google', 'apple', 'discord']);

export async function POST(
  request: NextRequest,
  { params }: RouteContext<'/api/auth/login/[provider]'>,
) {
  const { provider } = await params;
  if (!PROVIDERS.has(provider))
    return problem(404, '지원하지 않는 로그인이에요');
  if (!isSameOrigin(request))
    return problem(403, '이 화면에서 보낸 요청이 아니에요');
  const credential: unknown = await request.json().catch(() => undefined);
  if (typeof credential !== 'object' || credential === null)
    return problem(400, '로그인 정보를 읽지 못했어요');

  const upstream = await callApi(`/v1/auth/${provider}`, credential);
  if (!upstream) return unreachable();
  return upstream.ok ? sessionResponse(upstream) : passThrough(upstream);
}
