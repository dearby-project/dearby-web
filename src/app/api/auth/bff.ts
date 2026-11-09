import { NextResponse, type NextRequest } from 'next/server';
import { API_ORIGIN } from '@/shared/api';

// 로그인 BFF: 브라우저 대신 API 서버의 로그인·refresh·로그아웃을 부르고 refresh token을 httpOnly 쿠키로 둔다.
// 브라우저 자바스크립트는 refresh token을 보지 못하고, access token만 응답 본문으로 받아 메모리에 둔다.

const REFRESH_COOKIE = 'dearby_refresh';
// 이 세션을 연 로그인 제공자. 탈퇴 계정의 "복구하지 않기"가 그 연결만 끊는 데 쓴다(서버 #22).
// 새로 고쳐도 알 수 있게 refresh token과 함께 두고 함께 지운다
const PROVIDER_COOKIE = 'dearby_provider';
// 쿠키는 이 BFF 경로에만 실려 간다. 수명은 서버 refresh token(90일)과 같다
const sessionCookie = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/api/auth',
  maxAge: 60 * 60 * 24 * 90,
} as const;

/** 로그인을 넘기는 제공자(서버 /v1/auth/{provider}) */
export const PROVIDERS = new Set(['google', 'apple', 'discord']);

type TokenPair = {
  accessToken: string;
  refreshToken: string;
  user: { id: string; roles: string[] };
};

/** ProblemDetail 모양 오류 응답 */
export function problem(status: number, detail: string) {
  return NextResponse.json(
    { type: 'about:blank', status, detail },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  );
}

/**
 * CSRF 막기: 쿠키를 쓰거나 만드는 요청은 이 웹 화면에서 보낸 것만 받는다(Origin이 요청 받은 주소와 같아야 한다).
 * 역방향 프록시 뒤라면 프록시가 X-Forwarded-Host를 넘긴다.
 */
export function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get('origin');
  const host =
    request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  return origin !== null && host !== null && URL.parse(origin)?.host === host;
}

export function refreshTokenOf(request: NextRequest) {
  return request.cookies.get(REFRESH_COOKIE)?.value;
}

/** 이 세션을 연 제공자. 쿠키가 없거나(이 쿠키를 두기 전의 로그인) 모르는 값이면 undefined */
export function providerOf(request: NextRequest) {
  const provider = request.cookies.get(PROVIDER_COOKIE)?.value;
  return provider && PROVIDERS.has(provider) ? provider : undefined;
}

/** API 서버에 JSON POST. 닿지 못하면 null */
export async function callApi(
  path: `/v1/${string}`,
  body: unknown,
): Promise<Response | null> {
  try {
    return await fetch(`${API_ORIGIN}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
    });
  } catch {
    return null;
  }
}

/** 서버 오류는 상태와 ProblemDetail 본문을 그대로 넘긴다 */
export async function passThrough(upstream: Response) {
  return new NextResponse(await upstream.text(), {
    status: upstream.status,
    headers: {
      'Content-Type':
        upstream.headers.get('content-type') ?? 'application/json',
    },
  });
}

/**
 * 로그인·refresh 성공(TokenPair): refresh token은 쿠키에 넣고 본문에서는 뺀다.
 * 세션을 연 제공자도 쿠키에 두고(수명을 refresh token과 맞춘다) 본문에 싣는다. 모르면 null
 */
export async function sessionResponse(upstream: Response, provider?: string) {
  const { accessToken, refreshToken, user } =
    (await upstream.json()) as TokenPair;
  const response = NextResponse.json(
    { accessToken, user, provider: provider ?? null },
    { headers: { 'Cache-Control': 'no-store' } },
  );
  response.cookies.set(REFRESH_COOKIE, refreshToken, sessionCookie);
  if (provider) response.cookies.set(PROVIDER_COOKIE, provider, sessionCookie);
  return response;
}

export function clearSessionCookies(response: NextResponse) {
  for (const name of [REFRESH_COOKIE, PROVIDER_COOKIE])
    response.cookies.set(name, '', { ...sessionCookie, maxAge: 0 });
  return response;
}

export const unreachable = () =>
  problem(502, '서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요');
