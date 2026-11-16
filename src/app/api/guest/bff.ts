import { NextResponse, type NextRequest } from 'next/server';
import { ACCEPT_LANGUAGE, API_ORIGIN } from '@/shared/api';
import { problem } from '../auth/bff';

// 게스트 BFF: 가입하지 않은 사람이 QR로 받은 명함(dearby-server docs/api/card-exchange.md "게스트").
// API 서버는 CORS를 주지 않아 브라우저가 직접 부르지 못하므로 이 웹의 서버 쪽이 대신 부른다. 게스트 세션 값은 이 출처의 httpOnly 쿠키에 두고
// 서버로 갈 때 헤더 X-Guest-Session으로 옮겨 싣는다. 브라우저 자바스크립트는 세션 값을 보지 못하고 응답 본문에도 싣지 않는다.

/** 게스트 세션 값(서버가 만든 추측할 수 없는 값). httpOnly라 스크립트가 읽지 못한다. 이 BFF 경로에만 실려 간다 */
const SESSION_COOKIE = 'dearby_guest';
/**
 * 게스트 세션이 있다는 표시(값은 늘 "1", 비밀이 아니다). 스크립트가 읽을 수 있어, 로그인 직후 옮길 것이 있는지를
 * 요청 없이 알게 한다(features/claim-guest-cards). 세션 쿠키와 함께 굽고 함께 지운다
 */
export const MARKER_COOKIE = 'dearby_guest_present';
// 서버의 게스트 세션은 마지막으로 받은 때부터 30일 산다. 받을 때마다 쿠키도 다시 구워 늘린다
const MAX_AGE = 60 * 60 * 24 * 30;
const base = {
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: MAX_AGE,
} as const;

export const sessionOf = (request: NextRequest) =>
  request.cookies.get(SESSION_COOKIE)?.value;

export function keepSession(response: NextResponse, session: string) {
  response.cookies.set(SESSION_COOKIE, session, {
    ...base,
    httpOnly: true,
    path: '/api/guest',
  });
  response.cookies.set(MARKER_COOKIE, '1', { ...base, path: '/' });
  return response;
}

export function dropSession(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE, '', {
    ...base,
    httpOnly: true,
    path: '/api/guest',
    maxAge: 0,
  });
  response.cookies.set(MARKER_COOKIE, '', { ...base, path: '/', maxAge: 0 });
  return response;
}

/** 세션 쿠키가 없을 때의 응답: 서버의 "게스트 세션 없음"과 같은 모양(서버를 부르지 않는다) */
export const noSession = () =>
  dropSession(
    NextResponse.json(
      {
        type: 'about:blank',
        status: 404,
        code: 'GUEST_SESSION_NOT_FOUND',
        detail: '받아 둔 명함을 찾을 수 없어요',
      },
      { status: 404, headers: { 'Content-Type': 'application/problem+json' } },
    ),
  );

/** API 서버의 게스트 경로를 부른다. 닿지 못하면 null */
export async function callGuestApi(
  path: `/v1/guest/${string}`,
  {
    method = 'GET',
    session,
    authorization,
    body,
  }: {
    method?: string;
    session?: string;
    authorization?: string | null;
    body?: unknown;
  } = {},
): Promise<Response | null> {
  try {
    return await fetch(`${API_ORIGIN}${path}`, {
      method,
      headers: {
        ...ACCEPT_LANGUAGE,
        ...(session && { 'X-Guest-Session': session }),
        ...(authorization && { Authorization: authorization }),
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
    });
  } catch {
    return null;
  }
}

/**
 * 서버 응답을 그대로 넘긴다(본문 · 상태). 게스트 세션이 없다는 응답(404 GUEST_SESSION_NOT_FOUND)이면 쥐고 있던 쿠키를 버린다.
 * 본문은 한 번만 읽을 수 있어 글자로 읽어 넘긴다
 */
export async function passGuest(upstream: Response) {
  const text = await upstream.text();
  const response = new NextResponse(upstream.status === 204 ? null : text, {
    status: upstream.status,
    headers: {
      'Content-Type':
        upstream.headers.get('content-type') ?? 'application/json',
      'Cache-Control': 'no-store',
    },
  });
  return upstream.status === 404 && text.includes('GUEST_SESSION_NOT_FOUND')
    ? dropSession(response)
    : response;
}

// 방문자별 횟수 제한. 게스트 경로는 이 웹의 서버가 대신 불러 API 서버에는 모든 게스트가 한 주소로 보인다(서버의 제한이 게스트 전체의 상한이 된다).
// 그래서 여기서 방문자 주소로 가볍게 센다: 서버 인스턴스의 메모리에 두는 10분 고정 창이라 인스턴스가 여럿이거나 다시 뜨면 느슨해진다
// (정확히 세려면 공유 저장소나 플랫폼의 방화벽 규칙이 필요하다. docs/flows/cards.md "남용 막기")
const WINDOW_MS = 10 * 60 * 1000;
const windows = new Map<string, { count: number; resetAt: number }>();

/** 이 방문자가 name을 10분에 limit번 넘게 불렀으면 429 응답, 아니면 null */
export function limited(request: NextRequest, name: string, limit: number) {
  const visitor =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const key = `${name}:${visitor}`;
  const now = Date.now();
  // 지난 창은 치워 표가 끝없이 커지지 않게 한다
  if (windows.size > 5000)
    for (const [k, w] of windows) if (w.resetAt <= now) windows.delete(k);
  const current = windows.get(key);
  if (!current || current.resetAt <= now) {
    windows.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return null;
  }
  current.count += 1;
  if (current.count <= limit) return null;
  const retryAfterSeconds = Math.ceil((current.resetAt - now) / 1000);
  return NextResponse.json(
    {
      type: 'about:blank',
      status: 429,
      code: 'CARD_EXCHANGE_RATE_LIMITED',
      detail: '너무 여러 번 시도했어요. 잠시 뒤에 다시 시도해 주세요',
      retryAfterSeconds,
    },
    {
      status: 429,
      headers: {
        'Content-Type': 'application/problem+json',
        'Retry-After': String(retryAfterSeconds),
      },
    },
  );
}

export { problem };
