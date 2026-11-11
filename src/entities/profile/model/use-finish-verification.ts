'use client';

import type { FirebaseSession } from '@/shared/lib';
import { useSubmitVerification } from '../api/contact-verification';
import {
  isRetriableSubmit,
  type VerifyKind,
} from '../lib/contact-verification';
import type { MyProfile } from './types';

/**
 * 인증을 끝낸다: Firebase에서 받은 ID 토큰을 서버에 보내고, 끝난 일(성공 또는 처음부터 다시 해야 하는 오류)이면 Firebase 사용자를 지운다.
 * 연결 실패 · 502는 같은 토큰으로 다시 보낼 수 있으니 사용자를 남긴다(auth_time 5분 안에서만 의미가 있다. 새로 고치면 메모리의 로그인이 사라져 처음부터 다시 한다).
 * 성공하면 캐시가 서버가 준 프로필로 바뀐 뒤 그 프로필을 돌려준다
 */
export function useFinishVerification(kind: VerifyKind) {
  const { mutateAsync, isPending } = useSubmitVerification(kind);
  const finish = async (session: FirebaseSession): Promise<MyProfile> => {
    try {
      const profile = await mutateAsync(session.token);
      await session.dispose();
      return profile;
    } catch (error) {
      if (!isRetriableSubmit(error)) await session.dispose();
      throw error;
    }
  };
  return { finish, finishing: isPending };
}
