import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from '@dearby/design-system';
import {
  clearPendingEmail,
  savePendingEmail,
  toE164,
  usePendingEmail,
  useMyProfile,
  verifyErrorMessage,
  type VerifyKind,
} from '@/entities/profile';
import { useSession } from '@/entities/session';
import { sendEmailLink, startPhone, type PhoneChallenge } from '@/shared/lib';

/** 보낸 문자: 받는 번호(E.164), 코드를 기다리는 Firebase 인증, 보낸 때와 다시 받을 수 있게 되는 때(이 브라우저의 시계, ms) */
export type PhoneSent = {
  phone: string;
  challenge: PhoneChallenge;
  sentAt: number;
  cooldownUntil: number;
};

/** 다시 받기 간격(우리 쪽 제한. Firebase도 따로 제한한다)과 문자 코드를 이어 입력할 수 있는 시간(Firebase 코드 수명은 확인하지 못해 보수적으로) */
export const RESEND_MS = 60_000;
const PHONE_CODE_MS = 5 * 60_000;

/** 보낸 문자의 코드를 아직 입력할 수 있는지(시각을 읽는 함수라 렌더 밖에 둔다) */
const phoneAlive = (sent: PhoneSent) =>
  Date.now() - sent.sentAt < PHONE_CODE_MS;

/**
 * 연락처 묶음의 이메일 · 전화 인증 진행 상태와 동작. 진행 상태는 시트가 아니라 묶음이 들고 있어 시트를 닫았다 열어도 이어진다:
 * 이메일은 이 브라우저에 남긴 보낸 주소(다른 탭의 링크 인증도 알아챈다), 전화는 메모리의 문자 인증(새로 고치면 처음부터).
 * 링크로 인증이 끝나면(다른 탭이 보낸 주소를 지우거나 이 탭에 돌아왔을 때 프로필에 인증됨으로 보이면) 토스트를 띄우고 emailDone을 올린다
 */
export function useContactVerification() {
  const userId = useSession((state) => state.user?.id ?? '');
  // 다른 계정이 보낸 주소는 쓰지 않는다(공용 기기에서 로그아웃 뒤 다른 계정이 보낸 주소를 보거나 그 주소로 다시 보내지 않게)
  const pending = usePendingEmail();
  const emailSent = pending && pending.userId === userId ? pending : null;
  /** 링크로 이메일 인증이 끝날 때마다 하나씩 늘어난다(이메일을 고치는 시트가 보고 닫는다) */
  const [emailDone, setEmailDone] = useState(0);
  const [phoneSent, setPhoneSent] = useState<PhoneSent | null>(null);
  const [rowBusy, setRowBusy] = useState(false);
  const { refetch } = useMyProfile({ enabled: false });

  const sendEmail = async (email: string) => {
    await sendEmailLink(email, '/verify-email');
    savePendingEmail({ email, userId, at: Date.now() });
  };

  const sendPhone = async (phone: string) => {
    const challenge = await startPhone(phone);
    const at = Date.now();
    const sent = {
      phone,
      challenge,
      sentAt: at,
      cooldownUntil: at + RESEND_MS,
    };
    setPhoneSent(sent);
    return sent;
  };

  /** 이 주소가 프로필에 인증됨으로 들어갔는지(프로필을 다시 불러와 본다) */
  const emailVerified = useCallback(
    async (email: string) => {
      const { data } = await refetch();
      return !!data?.contacts.some(
        (c) => c.type === 'email' && c.value === email && c.verified,
      );
    },
    [refetch],
  );

  // 보낸 주소가 지워졌다(다른 탭이 링크로 인증을 끝냈거나 이 브라우저에서 바꿨다): 인증됨으로 들어갔으면 시트를 닫고 알린다
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (emailSent) {
      last.current = emailSent.email;
      return;
    }
    const email = last.current;
    last.current = null;
    if (!email) return;
    void emailVerified(email).then((done) => {
      if (!done) return;
      toast('이메일을 인증했어요');
      setEmailDone((n) => n + 1);
    });
  }, [emailSent, emailVerified]);

  // 링크를 연 탭에서 돌아오면 바로 확인한다(저장소 이벤트를 못 받는 환경 대비)
  useEffect(() => {
    if (!emailSent) return;
    const email = emailSent.email;
    const check = () => {
      if (document.visibilityState === 'hidden') return;
      void emailVerified(email).then((done) => done && clearPendingEmail());
    };
    window.addEventListener('focus', check);
    document.addEventListener('visibilitychange', check);
    return () => {
      window.removeEventListener('focus', check);
      document.removeEventListener('visibilitychange', check);
    };
  }, [emailSent, emailVerified]);

  /**
   * 줄의 "인증하기": 같은 값으로 메일 · 문자를 보내고 시트를 보낸 상태로 연다(open). 이미 보낸 것이 살아 있으면 다시 보내지 않고 그 상태를 연다.
   * 옛 전화 표기를 E.164로 바꿀 수 없으면 보내지 않고 입력 단계로 연다. 보내지 못하면 토스트
   */
  const startFromRow = async (
    kind: VerifyKind,
    value: string,
    open: () => void,
  ) => {
    const phone = kind === 'phone' ? toE164(value) : null;
    if (kind === 'phone' && phone === null) return open();
    if (kind === 'email' && emailSent?.email === value) return open();
    if (kind === 'phone' && phoneSent?.phone === phone && phoneAlive(phoneSent))
      return open();
    setRowBusy(true);
    try {
      if (kind === 'email') await sendEmail(value);
      else await sendPhone(phone!);
      open();
    } catch (error) {
      toast.error(verifyErrorMessage(kind, error));
    } finally {
      setRowBusy(false);
    }
  };

  return {
    emailSent,
    phoneSent,
    emailDone,
    rowBusy,
    sendEmail,
    sendPhone,
    startFromRow,
    dropPhone: () => setPhoneSent(null),
  };
}
