/** API 오류. 화면은 status와 code로 나누고, detail은 서버가 사용자에게 보여도 된다고 준 문장이다(ProblemDetail). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly detail?: string,
    readonly code?: string,
  ) {
    super(detail ?? `API ${status}`);
    this.name = 'ApiError';
  }
}

type ApiPath = `/v1/${string}` | `/api/${string}`;

/**
 * 브라우저에서 API를 부른다. /v1 요청은 next.config.ts의 rewrites가 API_ORIGIN으로 넘기니
 * 브라우저가 보기에는 같은 주소라 CORS가 없다. /api는 이 웹의 라우트 핸들러(로그인 쿠키를 다루는 BFF)다.
 * 서버 컴포넌트에서는 상대 주소를 쓸 수 없어 이 함수를 쓰지 않는다.
 */
export async function apiFetch<T>(
  path: ApiPath,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(path, init);
  if (!response.ok) {
    const body = (await response.json().catch(() => undefined)) as
      { detail?: unknown; code?: unknown } | undefined;
    const text = (value: unknown) =>
      typeof value === 'string' ? value : undefined;
    throw new ApiError(response.status, text(body?.detail), text(body?.code));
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
