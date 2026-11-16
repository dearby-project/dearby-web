import { NextResponse, type NextRequest } from 'next/server';
import { isSameOrigin, unreachable } from '../../auth/bff';
import {
  callGuestApi,
  dropSession,
  limited,
  passGuest,
  problem,
  sessionOf,
} from '../bff';

// 가입한 뒤 옮기기(POST /v1/guest/claims, 로그인 필요): 이 브라우저의 게스트 세션이 받은 명함을 로그인한 계정으로 옮긴다.
// 화면이 access token을 Authorization으로 보내고, 여기서 쿠키의 세션 값을 헤더로 옮겨 싣는다(본문 없음).
// 옮겼거나(200) 옮길 수 없는 세션이면(400 GUEST_CLAIM_INVALID) 쿠키를 버린다. 프로필이 없으면(404) 쿠키를 남겨 프로필을 만든 뒤 다시 부르게 한다
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request))
    return problem(403, '이 화면에서 보낸 요청이 아니에요');
  const over = limited(request, 'guest-claim', 30);
  if (over) return over;
  const session = sessionOf(request);
  // 옮길 것이 없다: 서버를 부르지 않는다(표시 쿠키만 남아 있었으면 지운다)
  if (!session) return dropSession(NextResponse.json({ receivedCardIds: [] }));
  const upstream = await callGuestApi('/v1/guest/claims', {
    method: 'POST',
    session,
    authorization: request.headers.get('authorization'),
  });
  if (!upstream) return unreachable();
  const response = await passGuest(upstream);
  return upstream.ok || upstream.status === 400
    ? dropSession(response)
    : response;
}
