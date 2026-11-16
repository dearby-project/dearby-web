import { NextResponse, type NextRequest } from 'next/server';
import { isSameOrigin, unreachable } from '../../auth/bff';
import {
  callGuestApi,
  keepSession,
  limited,
  passGuest,
  problem,
  sessionOf,
} from '../bff';

// 게스트로 받기(POST /v1/guest/card-exchanges {code}): 가입하지 않은 사람이 QR의 코드로 띄운 사람의 명함을 받는다.
// 서버가 새 세션을 만들었으면(session) httpOnly 쿠키에 넣고 본문에서는 뺀다. 쥐고 있던 세션으로 받았으면 쿠키를 다시 구워 30일을 늘린다
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request))
    return problem(403, '이 화면에서 보낸 요청이 아니에요');
  const over = limited(request, 'guest-receive', 30);
  if (over) return over;
  const { code } = (await request.json().catch(() => ({}))) as {
    code?: unknown;
  };
  if (typeof code !== 'string') return problem(400, '코드가 없어요');
  const held = sessionOf(request);
  const upstream = await callGuestApi('/v1/guest/card-exchanges', {
    method: 'POST',
    session: held,
    body: { code },
  });
  if (!upstream) return unreachable();
  if (!upstream.ok) return passGuest(upstream);
  const { session, receivedCard } = (await upstream.json()) as {
    session: string | null;
    receivedCard: unknown;
  };
  const response = NextResponse.json(
    { receivedCard },
    { headers: { 'Cache-Control': 'no-store' } },
  );
  const value = session ?? held;
  return value ? keepSession(response, value) : response;
}
