import type { NextRequest } from 'next/server';
import { unreachable } from '../../auth/bff';
import { callGuestApi, noSession, passGuest, sessionOf } from '../bff';

// 게스트의 받은 명함 목록(GET /v1/guest/received-cards). 세션 쿠키가 없으면 서버를 부르지 않고 "세션 없음"으로 답한다
export async function GET(request: NextRequest) {
  const session = sessionOf(request);
  if (!session) return noSession();
  const upstream = await callGuestApi('/v1/guest/received-cards', { session });
  return upstream ? passGuest(upstream) : unreachable();
}
