import { useState, type FormEvent } from 'react';
import { firebaseErrorCode, useNow, type FirebaseSession } from '@/shared/lib';
import {
  isAlreadyVerified,
  isRetriableSubmit,
  retryAfterSeconds,
  useFinishVerification,
  verifyErrorMessage,
} from '@/entities/profile';
import type { PhoneSent } from './use-contact-verification';

/**
 * 문자 코드 입력의 동작. 코드를 확인하면 Firebase 인증이 끝나고, 곧바로 받은 ID 토큰을 서버에 보낸다(5분 안).
 * - 코드가 틀리면 입력을 비우고 다시 입력하게 한다. 코드가 만료됐거나 서버가 그 인증을 받지 못한 일이면 새 코드를 받게 한다(dead).
 * - 서버가 일시 장애(연결 실패 · 502)면 같은 토큰으로 다시 보낼 수 있게 인증 결과(session)를 들고 있는다
 * - 이미 인증한 번호(409)면 프로필이 다시 불러와지므로 성공으로 친다
 * - 다시 받기는 보낸 뒤 60초는 막는다
 */
export function usePhoneCode({
  sent,
  resend,
  onBack,
  onVerified,
}: {
  sent: PhoneSent;
  /** 같은 번호로 문자를 다시 보내고 새 상태를 돌려준다 */
  resend: (phone: string) => Promise<PhoneSent>;
  onBack: () => void;
  onVerified: () => void;
}) {
  const now = useNow();
  // 입력 칸에 초점을 다시 주라는 신호(칸은 화면이 들고 있다)
  const [focusSignal, setFocusSignal] = useState(0);
  const refocus = () => setFocusSignal((n) => n + 1);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [dead, setDead] = useState(false);
  const [working, setWorking] = useState(false);
  const [session, setSession] = useState<FirebaseSession | null>(null);
  const { finish } = useFinishVerification('phone');

  // 서버가 하루 한도(429)를 알려 주면 그동안은 다시 받아도 또 429라 문자 비용만 든다: 그 시간까지 막는다
  const [blockedUntil, setBlockedUntil] = useState(0);
  const wait = Math.max(
    0,
    Math.ceil((Math.max(sent.cooldownUntil, blockedUntil) - now) / 1000),
  );

  const submitToServer = async (credential: FirebaseSession) => {
    try {
      await finish(credential);
      onVerified();
    } catch (e) {
      if (isAlreadyVerified(e, 'phone')) return onVerified();
      setError(verifyErrorMessage('phone', e));
      const limit = retryAfterSeconds(e);
      if (limit !== undefined) setBlockedUntil(Date.now() + limit * 1000);
      if (isRetriableSubmit(e)) setSession(credential);
      else {
        setSession(null);
        setDead(true);
      }
    }
  };

  const confirm = async (event: FormEvent) => {
    event.preventDefault();
    if (working || dead) return;
    if (!session && code.length !== 6) return;
    setWorking(true);
    setError(null);
    try {
      if (session) await submitToServer(session);
      else {
        let credential: FirebaseSession;
        try {
          credential = await sent.challenge.confirm(code);
        } catch (e) {
          setError(verifyErrorMessage('phone', e));
          const firebaseCode = firebaseErrorCode(e);
          if (firebaseCode === 'auth/invalid-verification-code') {
            setCode('');
            refocus();
          } else if (
            firebaseCode === 'auth/code-expired' ||
            firebaseCode === 'auth/session-expired'
          )
            setDead(true);
          return;
        }
        await submitToServer(credential);
      }
    } finally {
      setWorking(false);
    }
  };

  const again = async () => {
    if (working || wait > 0) return;
    setWorking(true);
    try {
      await resend(sent.phone);
      setError(null);
      setDead(false);
      setSession(null);
      setCode('');
      refocus();
    } catch (e) {
      setError(verifyErrorMessage('phone', e));
    } finally {
      setWorking(false);
    }
  };

  return {
    phone: sent.phone,
    code,
    setCode: (value: string) => {
      // 붙여 넣은 "266 387"처럼 숫자가 아닌 글자는 버린다
      setCode(value.replace(/\D/g, '').slice(0, 6));
      setError(null);
    },
    focusSignal,
    error,
    dead,
    working,
    /** 서버가 일시 장애라 같은 인증으로 다시 보낼 수 있다 */
    canRetry: session !== null,
    wait,
    confirm,
    again,
    back: onBack,
  };
}
