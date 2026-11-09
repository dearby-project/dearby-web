/** API 오류. 화면은 status로 나누고, detail은 서버가 사용자에게 보여도 된다고 준 문장이다(ProblemDetail). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly detail?: string,
  ) {
    super(detail ?? `API ${status}`);
    this.name = 'ApiError';
  }
}

/**
 * 브라우저에서 API를 부른다. /v1 요청은 next.config.ts의 rewrites가 API_ORIGIN으로 넘기니
 * 브라우저가 보기에는 같은 주소라 CORS가 없다. 서버 컴포넌트에서는 상대 주소를 쓸 수 없어 이 함수를 쓰지 않는다.
 */
export async function apiFetch<T>(path: `/v1/${string}`, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init);
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => undefined);
    const detail = (body as { detail?: unknown } | undefined)?.detail;
    throw new ApiError(response.status, typeof detail === 'string' ? detail : undefined);
  }
  return response.status === 204 ? (undefined as T) : ((await response.json()) as T);
}
