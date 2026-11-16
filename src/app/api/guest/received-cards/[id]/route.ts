import type { NextRequest } from 'next/server';
import { unreachable } from '../../../auth/bff';
import { callGuestApi, noSession, passGuest, sessionOf } from '../../bff';

// 게스트의 받은 명함 하나(GET /v1/guest/received-cards/{id})
export async function GET(
  request: NextRequest,
  { params }: RouteContext<'/api/guest/received-cards/[id]'>,
) {
  const session = sessionOf(request);
  if (!session) return noSession();
  const { id } = await params;
  const upstream = await callGuestApi(
    `/v1/guest/received-cards/${encodeURIComponent(id)}`,
    { session },
  );
  return upstream ? passGuest(upstream) : unreachable();
}
