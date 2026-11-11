'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authorizedFetch } from '@/entities/session';
import {
  isAlreadyVerified,
  type VerifyKind,
} from '../lib/contact-verification';
import type { MyProfile } from '../model/types';
import { applyProfile, useMyProfileKey } from './my-profile';

/**
 * Firebase 인증을 마친 뒤 받은 ID 토큰을 서버에 보낸다(POST /v1/profiles/me/{email|phone}-verifications {idToken}).
 * 서버가 토큰에서 주소 · 번호를 읽어 프로필 연락처를 바꾸고(인증됨 · 비공개) 내 프로필을 준다: 캐시를 그것으로 바꾼다.
 * 프로필 고치기와 같은 scope라 차례대로 간다. 이미 인증했다는 409는 캐시가 낡은 것이니 다시 불러오게 한다
 */
export function useSubmitVerification(kind: VerifyKind) {
  const queryKey = useMyProfileKey();
  const queryClient = useQueryClient();
  return useMutation({
    scope: { id: 'profile-me' },
    mutationFn: (idToken: string) =>
      authorizedFetch<MyProfile>(`/v1/profiles/me/${kind}-verifications`, {
        method: 'POST',
        body: { idToken },
      }),
    onSuccess: (profile) => applyProfile(queryClient, queryKey, profile),
    onError: (error) => {
      if (isAlreadyVerified(error, kind))
        void queryClient.invalidateQueries({ queryKey });
    },
  });
}
