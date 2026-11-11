'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  clearPendingEmail,
  verifyErrorMessage,
  type PendingEmail,
} from '@/entities/profile';
import { useNow } from '@/shared/lib';
import { RESEND_MS } from './use-contact-verification';

/**
 * "메일을 보냈어요" 상태의 동작: 다시 보내기(보낸 뒤 60초는 막는다)와 다른 주소로 바꾸기(보낸 주소를 지운다).
 * 링크 인증이 끝나면 연락처 묶음이 알아채 시트를 닫으므로 여기서는 기다리기만 한다
 */
export function useEmailSent({
  pending,
  resend,
  onBack,
}: {
  pending: PendingEmail;
  /** 같은 주소로 메일을 다시 보낸다(보낸 주소의 시각도 새로 남는다) */
  resend: (email: string) => Promise<void>;
  /** 다른 주소로 바꾸러 입력으로 돌아간다. 방금 주소를 입력 칸에 남기려고 알려 준다 */
  onBack: (email: string) => void;
}) {
  const now = useNow();
  const [error, setError] = useState<string | null>(null);
  const [resent, setResent] = useState(false);
  const send = useMutation({
    mutationFn: () => resend(pending.email),
    onSuccess: () => {
      setError(null);
      setResent(true);
    },
    onError: (e) => setError(verifyErrorMessage('email', e)),
  });
  const wait = Math.max(0, Math.ceil((pending.at + RESEND_MS - now) / 1000));
  return {
    email: pending.email,
    wait,
    sending: send.isPending,
    error,
    /** 다시 보냈다는 알림(role=status) */
    notice: resent && !error ? '인증 메일을 다시 보냈어요' : null,
    resend: () => {
      setResent(false);
      send.mutate();
    },
    back: () => {
      clearPendingEmail();
      onBack(pending.email);
    },
  };
}
