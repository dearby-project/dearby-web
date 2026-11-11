import { useEffect, useRef, useState } from 'react';
import { toast } from '@dearby/design-system';
import { phoneDisplay, samePhone } from '@/entities/profile';
import { VERIFY_RULES } from '../lib/verify-rules';
import type { Entry } from './patch';
import type { VerifyStart } from './use-entry-form';
import type { useContactVerification } from './use-contact-verification';

type Verification = ReturnType<typeof useContactVerification>;

/**
 * 연락처 시트의 이메일 · 전화 인증 부분의 상태와 동작. 시트는 입력(EntryForm) → 보낸 상태(이메일 EmailSent · 전화 PhoneCode)로 바뀐다.
 * 보낸 상태는 이 시트에서 방금 보냈거나 줄의 "인증하기"로 열었을 때만 보인다(연필은 공개 여부 바꾸기 · 지우기를 가리지 않게 입력으로 연다).
 * 진행 상태 자체는 연락처 묶음(verification)이 들고 있어 시트를 닫아도 남는다. 다른 탭의 링크로 이메일 인증이 끝나면
 * 이메일을 고치는 시트만 닫는다(LINE · 전화를 고치던 입력은 두고 토스트만 뜬다)
 */
export function useContactSheetVerification({
  chosen,
  savedValue,
  verification,
  showSent,
  onClose,
}: {
  chosen: string | null;
  /** 저장된 연락처의 값(서버가 준 그대로, 없으면 빈 글자) */
  savedValue: string;
  verification: Verification;
  /** 열 때부터 보낸 상태를 보인다(줄의 인증하기) */
  showSent: boolean;
  onClose: () => void;
}) {
  const [sentShown, setSentShown] = useState(showSent);
  // 보낸 상태에서 다른 값으로 바꾸러 돌아와도 입력 칸에 방금 값을 남긴다
  const [draft, setDraft] = useState<string>();
  const { emailSent, phoneSent } = verification;

  const baseline = useRef(verification.emailDone);
  useEffect(() => {
    if (chosen === 'email' && verification.emailDone > baseline.current)
      onClose();
  }, [chosen, verification.emailDone, onClose]);

  const stage =
    sentShown && chosen === 'email' && emailSent
      ? ('email-sent' as const)
      : sentShown && chosen === 'phone' && phoneSent
        ? ('phone-code' as const)
        : null;

  const entryVerify: VerifyStart | undefined =
    chosen === 'email' || chosen === 'phone'
      ? {
          rule: VERIFY_RULES[chosen],
          initial: draft,
          start: async (target) => {
            if (chosen === 'email') await verification.sendEmail(target);
            else await verification.sendPhone(target);
            setSentShown(true);
          },
        }
      : undefined;

  return {
    stage,
    entryVerify,
    /** 입력 칸의 처음 값: 전화는 E.164로 저장돼 있어 국내 표기로 보인다 */
    inputValue: chosen === 'phone' ? phoneDisplay(savedValue) : savedValue,
    /** 고치기 본문의 값: 같은 번호면 받은 값(E.164) 그대로 보낸다(바꿔 보내면 서버가 400) */
    bodyEntry: (next: Entry | null): Entry | null =>
      next && chosen === 'phone' && samePhone(next.value, savedValue)
        ? { ...next, value: savedValue }
        : next,
    emailSentProps: emailSent && {
      pending: emailSent,
      resend: verification.sendEmail,
      onBack: (email: string) => {
        setDraft(email);
        setSentShown(false);
      },
    },
    phoneCodeProps: phoneSent && {
      sent: phoneSent,
      resend: verification.sendPhone,
      onBack: () => {
        setDraft(phoneDisplay(phoneSent.phone));
        setSentShown(false);
        verification.dropPhone();
      },
      onVerified: () => {
        verification.dropPhone();
        onClose();
        toast('전화번호를 인증했어요');
      },
    },
  };
}
