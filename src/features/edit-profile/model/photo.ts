'use client';

import { useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from '@dearby/design-system';
import { useUpdateProfile } from '@/entities/profile';
import { authorizedFetch } from '@/entities/session';
import { ApiError, errorMessage } from '@/shared/api';
import { isProviderOff, markProviderOff } from '@/shared/lib';
import { PhotoDecodeError, squareJpeg } from '../lib/photo-image';

// 프로필 사진 바꾸기(서버 docs/api/profile.md "웹이 구현할 순서", uploads.md "클라이언트 구현 순서").
// 올릴 주소 받기(POST /v1/uploads)도 다른 API처럼 같은 출처 /v1을 access token으로 부른다(next.config.ts rewrites).
// 서버 문서의 BFF는 "서버가 CORS를 주지 않아 브라우저가 직접 못 부른다"는 전제인데 rewrites가 이미 같은 출처로 넘기고,
// 토큰은 브라우저 메모리에 있고 BFF 쿠키는 /api/auth에만 실려 라우트 핸들러를 두어도 용도를 막지 못한다.
// 용도 확인은 서버가 붙일 때 한다(다른 용도의 업로드 id는 UPLOAD_NOT_FOUND)

/** 서버가 저장소를 꺼 두었다고 답하면(503 STORAGE_DISABLED) 그 탭에서 사진 바꾸기를 숨긴다(shared/lib/disabled.ts) */
const STORAGE = 'storage';

/** 저장소가 꺼져 있다고 답한 적이 있는지. 브라우저에서만 부른다 */
const isStorageOff = () => isProviderOff(STORAGE);

/** 201 응답에서 쓰는 칸. method는 늘 PUT이다 */
type UploadTicket = {
  id: string;
  url: string;
  headers: Record<string, string>;
};

/** 저장소(S3)로 올리는 PUT이 실패했다: 연결 끊김 · 저장소 CORS · 주소 만료(403) · 저장소 일시 오류 */
class PhotoPutError extends Error {}

/** 줄인 사진과, 올렸으면 그 업로드 id. 다시 시도할 때 쓴다 */
type Prepared = { blob: Blob; uploadId?: string };

/**
 * 고른 파일 → 정사각 JPEG(lib/photo-image) → 올릴 주소 받기 → 저장소에 PUT → PATCH /v1/profiles/me {imageUploadId}.
 * 저장은 useUpdateProfile(같은 scope)이라 적용하기 · 시트 저장과 차례대로 가고, 성공하면 그 훅이 내 프로필 캐시를 바꾼다(화면을 떠나도).
 * retry는 실패한 단계에 맞춰 다시 한다: 저장(PATCH)이 연결 실패 · 5xx면 같은 업로드 id로 저장만, 그 밖(UPLOAD_NOT_FOUND ·
 * UPLOAD_MISMATCH · PUT 실패 · 429 등)은 같은 사진으로 올릴 주소부터 새로. 사진을 열지 못했으면 다시 시도할 것이 없다(canRetry false)
 */
export function useChangePhoto() {
  const update = useUpdateProfile();
  const last = useRef<Prepared | null>(null);
  const [storageOff, setStorageOff] = useState(isStorageOff);
  const mutation = useMutation({
    mutationFn: async (photo: File | Prepared) => {
      const prepared =
        photo instanceof File ? { blob: await squareJpeg(photo) } : photo;
      last.current = prepared;
      let uploadId = prepared.uploadId;
      if (!uploadId) {
        const ticket = await authorizedFetch<UploadTicket>('/v1/uploads', {
          method: 'POST',
          body: {
            purpose: 'PROFILE_IMAGE',
            contentType: 'image/jpeg',
            size: prepared.blob.size,
          },
        });
        // 저장소로 가는 요청이라 서버가 준 헤더만 붙이고 쿠키 · Authorization은 싣지 않는다. 성공 본문은 비어 있다
        const response = await fetch(ticket.url, {
          method: 'PUT',
          headers: ticket.headers,
          body: prepared.blob,
          credentials: 'omit',
        }).catch(() => null);
        if (!response?.ok) throw new PhotoPutError();
        uploadId = ticket.id;
        last.current = { ...prepared, uploadId };
      }
      return update.mutateAsync({ imageUploadId: uploadId });
    },
    // 화면을 떠난 뒤 끝나도 알린다(저장은 이미 됐다)
    onSuccess: () => toast('사진을 바꿨어요'),
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'STORAGE_DISABLED') {
        markProviderOff(STORAGE);
        setStorageOff(true);
      }
    },
  });
  const retry = () => {
    const prepared = last.current;
    if (!prepared) return;
    const { error } = mutation;
    const sameId =
      prepared.uploadId &&
      !(error instanceof PhotoPutError) &&
      (!(error instanceof ApiError) || error.status >= 500);
    mutation.mutate(sameId ? prepared : { blob: prepared.blob });
  };
  return {
    change: (file: File) => mutation.mutate(file),
    retry,
    canRetry: mutation.isError && !(mutation.error instanceof PhotoDecodeError),
    isPending: mutation.isPending,
    error: mutation.error,
    reset: mutation.reset,
    /** 저장소가 꺼져 있다(이 탭에서 답을 받은 적이 있다). 바꾸기를 숨긴다 */
    storageOff,
  };
}

/** 사진 바꾸기 실패 안내. 서버가 준 문장(detail)이 있으면 그것 */
export function photoErrorMessage(error: Error) {
  if (error instanceof PhotoDecodeError)
    return '이 사진은 쓸 수 없어요. 다른 사진을 골라 주세요';
  if (error instanceof PhotoPutError)
    return '사진을 올리지 못했어요. 연결을 확인하고 다시 시도해 주세요';
  if (!(error instanceof ApiError))
    return '사진을 바꾸지 못했어요. 다시 시도해 주세요';
  switch (error.code) {
    case 'STORAGE_DISABLED':
      return '지금은 사진을 바꿀 수 없어요';
    case 'UPLOAD_RATE_LIMITED':
      return errorMessage(
        error,
        '사진을 너무 자주 올렸어요. 잠시 뒤 다시 시도해 주세요',
      );
    case 'UPLOAD_NOT_FOUND':
    case 'UPLOAD_MISMATCH':
      return '올린 사진을 찾지 못했어요. 다시 시도하면 새로 올려요';
  }
  return errorMessage(error, '사진을 바꾸지 못했어요. 다시 시도해 주세요');
}
