/**
 * API 오류. 화면은 status와 code로 나누고, detail은 서버가 사용자에게 보여도 된다고 준 문장이다(ProblemDetail).
 * body는 응답 본문 전체다: 오류마다 덧붙는 칸(429의 retryAfterSeconds, 틀린 코드의 remainingAttempts)을 읽는다(numberField).
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly detail?: string,
    readonly code?: string,
    readonly body?: Record<string, unknown>,
  ) {
    super(detail ?? `API ${status}`);
    this.name = 'ApiError';
  }
}

/**
 * API 서버 주소(/v1 앞까지). 서버(라우트 핸들러·서버 컴포넌트)에서만 쓴다: NEXT_PUBLIC_ 값이 아니라 브라우저에서는 비어 있다.
 * next.config.ts의 rewrites와 같은 값을 실행할 때 읽는다.
 */
export const API_ORIGIN = (
  process.env.API_ORIGIN ?? 'http://localhost:8080'
).replace(/\/$/, '');

type ApiPath = `/v1/${string}` | `/api/${string}`;

/**
 * 응답 언어. 서버는 Accept-Language로 분류 이름(직무 · 직급)을 고르고 헤더가 없으면 영어를 먼저 준다(docs/api/job-category.md "이름의 언어").
 * 화면이 한국어뿐이라 브라우저 언어(영어 브라우저)와 서버 컴포넌트(헤더 없음)에 맡기지 않고 늘 한국어로 묻는다
 */
export const ACCEPT_LANGUAGE = { 'Accept-Language': 'ko' } as const;

/**
 * 브라우저에서 API를 부른다. /v1 요청은 next.config.ts의 rewrites가 API_ORIGIN으로 넘기니
 * 브라우저가 보기에는 같은 주소라 CORS가 없다. /api는 이 웹의 라우트 핸들러(로그인 쿠키를 다루는 BFF)다.
 * 서버 컴포넌트에서는 상대 주소를 쓸 수 없어 이 함수를 쓰지 않는다.
 */
export async function apiFetch<T>(
  path: ApiPath,
  init?: RequestInit,
): Promise<T> {
  const headers = new Headers(init?.headers);
  if (!headers.has('Accept-Language'))
    headers.set('Accept-Language', ACCEPT_LANGUAGE['Accept-Language']);
  const response = await fetch(path, { ...init, headers });
  if (!response.ok) {
    const body = (await response.json().catch(() => undefined)) as
      Record<string, unknown> | undefined;
    const text = (value: unknown) =>
      typeof value === 'string' ? value : undefined;
    throw new ApiError(
      response.status,
      text(body?.detail),
      text(body?.code),
      body,
    );
  }
  return response.status === 204
    ? (undefined as T)
    : ((await response.json()) as T);
}

/** POST. 본문이 있으면 JSON으로 보낸다. */
export function apiPost<T>(path: ApiPath, body?: unknown): Promise<T> {
  return apiFetch<T>(path, {
    method: 'POST',
    ...(body !== undefined && {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  });
}

/** 오류 본문의 숫자 칸(없거나 숫자가 아니면 undefined) */
export const numberField = (error: unknown, name: string) => {
  const value = error instanceof ApiError ? error.body?.[name] : undefined;
  return typeof value === 'number' ? value : undefined;
};

/** 화면에 보일 오류 문장: 서버가 준 안내(detail)가 있으면 그것, 없으면(연결 실패 등) fallback */
export const errorMessage = (error: unknown, fallback: string) =>
  (error instanceof ApiError && error.detail) || fallback;
