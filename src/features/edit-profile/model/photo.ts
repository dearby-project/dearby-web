'use client';

import { useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from '@dearby/design-system';
import { useUpdateProfile } from '@/entities/profile';
import { uploadJpeg, UploadPutError } from '@/entities/upload';
import { ApiError, errorMessage } from '@/shared/api';
import { ImageDecodeError, isProviderOff, markProviderOff } from '@/shared/lib';
import { squareJpeg } from '../lib/photo-image';

// 프로필 사진 바꾸기(서버 docs/api/profile.md "웹이 구현할 순서", uploads.md "클라이언트 구현 순서"). 올리기는 entities/upload

/** 서버가 저장소를 꺼 두었다고 답하면(503 STORAGE_DISABLED) 그 탭에서 사진 바꾸기를 숨긴다(shared/lib/disabled.ts) */
const STORAGE = 'storage';

/** 저장소가 꺼져 있다고 답한 적이 있는지. 브라우저에서만 부른다 */
const isStorageOff = () => isProviderOff(STORAGE);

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
        uploadId = await uploadJpeg('PROFILE_IMAGE', prepared.blob);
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
      !(error instanceof UploadPutError) &&
      (!(error instanceof ApiError) || error.status >= 500);
    mutation.mutate(sameId ? prepared : { blob: prepared.blob });
  };
  return {
    change: (file: File) => mutation.mutate(file),
    retry,
    canRetry: mutation.isError && !(mutation.error instanceof ImageDecodeError),
    isPending: mutation.isPending,
    error: mutation.error,
    reset: mutation.reset,
    /** 저장소가 꺼져 있다(이 탭에서 답을 받은 적이 있다). 바꾸기를 숨긴다 */
    storageOff,
  };
}

/** 사진 바꾸기 실패 안내. 서버가 준 문장(detail)이 있으면 그것 */
export function photoErrorMessage(error: Error) {
  if (error instanceof ImageDecodeError)
    return '이 사진은 쓸 수 없어요. 다른 사진을 골라 주세요';
  if (error instanceof UploadPutError)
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
