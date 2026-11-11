import { authorizedFetch } from '@/entities/session';

// 파일 올리기(서버 docs/api/uploads.md "클라이언트 구현 순서"). 올릴 주소 받기(POST /v1/uploads)도 다른 API처럼 같은 출처 /v1을
// access token으로 부른다(next.config.ts rewrites). 서버 문서의 BFF는 "서버가 CORS를 주지 않아 브라우저가 직접 못 부른다"는 전제인데
// rewrites가 이미 같은 출처로 넘기고, 토큰은 브라우저 메모리에 있고 BFF 쿠키는 /api/auth에만 실려 라우트 핸들러를 두어도 용도를 막지 못한다.
// 용도 확인은 서버가 붙일 때 한다(다른 용도의 업로드 id는 UPLOAD_NOT_FOUND)

/** 업로드 용도(docs/api/uploads.md "용도") */
export type UploadPurpose = 'PROFILE_IMAGE' | 'PROGRAM_COVER';

/** 201 응답에서 쓰는 칸. method는 늘 PUT이다 */
type UploadTicket = {
  id: string;
  url: string;
  headers: Record<string, string>;
};

/** 저장소(S3)로 올리는 PUT이 실패했다: 연결 끊김 · 저장소 CORS · 주소 만료(403) · 저장소 일시 오류. 올릴 주소부터 새로 받는다 */
export class UploadPutError extends Error {}

/**
 * JPEG 하나를 올리고 업로드 id를 돌려준다: 올릴 주소 받기 → 저장소에 PUT. 받는 API에 이 id를 보내야 붙는다.
 * 주소 받기의 실패는 ApiError(503 STORAGE_DISABLED · 429 UPLOAD_RATE_LIMITED 등), PUT 실패는 UploadPutError다
 */
export async function uploadJpeg(purpose: UploadPurpose, blob: Blob) {
  const ticket = await authorizedFetch<UploadTicket>('/v1/uploads', {
    method: 'POST',
    body: { purpose, contentType: 'image/jpeg', size: blob.size },
  });
  // 저장소로 가는 요청이라 서버가 준 헤더만 붙이고 쿠키 · Authorization은 싣지 않는다. 성공 본문은 비어 있다
  const response = await fetch(ticket.url, {
    method: 'PUT',
    headers: ticket.headers,
    body: blob,
    credentials: 'omit',
  }).catch(() => null);
  if (!response?.ok) throw new UploadPutError();
  return ticket.id;
}
