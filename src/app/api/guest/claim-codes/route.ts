import type { NextRequest } from 'next/server';
import { isSameOrigin, unreachable } from '../../auth/bff';
import {
  callGuestApi,
  limited,
  noSession,
  passGuest,
  problem,
  sessionOf,
} from '../bff';

// 이관 코드(POST /v1/guest/claim-codes): "앱에서 이어받기"에 쓰는 10분짜리 일회용 코드. 화면이 /claim#코드로 보낸다
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request))
    return problem(403, '이 화면에서 보낸 요청이 아니에요');
  const over = limited(request, 'guest-claim-code', 10);
  if (over) return over;
  const session = sessionOf(request);
  if (!session) return noSession();
  const upstream = await callGuestApi('/v1/guest/claim-codes', {
    method: 'POST',
    session,
  });
  return upstream ? passGuest(upstream) : unreachable();
}
