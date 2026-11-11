import { samePhone, toE164, type VerifyKind } from '@/entities/profile';

/**
 * 인증이 필요한 연락처(이메일 · 전화)의 입력 규칙. 서버는 고치기로 이 두 값을 다른 값으로 바꾸거나 새로 넣는 것을 400으로 막고
 * Firebase 인증(이메일 링크 · 문자 코드)을 마친 토큰으로만 바꾼다. 같은 값의 공개 여부 바꾸기와 지우기는 고치기다
 */
export type VerifyRule = {
  kind: VerifyKind;
  /** 입력이 저장된 값과 다른 값인가(비었으면 지우기라 인증할 것이 없다) */
  differs: (input: string, saved: string) => boolean;
  /** Firebase에 넘길 값(이메일은 앞뒤 공백을 뗀 주소, 전화는 E.164). 보낼 수 없는 값이면 null */
  target: (input: string) => string | null;
  /** 인증을 시작하는 버튼 글자 */
  cta: string;
  /** 보낼 수 없는 값이라는 안내 */
  invalid: string;
  /** 인증으로 바꾸는 동안의 안내(저장된 값이 있을 때 · 없을 때) */
  noteChange: string;
  noteAdd: string;
};

const EMAIL: VerifyRule = {
  kind: 'email',
  differs: (input, saved) => input.trim() !== '' && input.trim() !== saved,
  target: (input) => input.trim() || null,
  cta: '인증 메일 받기',
  invalid: '이메일 주소를 입력해 주세요',
  noteChange:
    '이 주소로 인증 메일을 보내요. 인증하기 전에는 지금 주소가 그대로예요. 인증한 주소는 비공개로 시작해요',
  noteAdd: '이 주소로 인증 메일을 보내요. 인증하면 추가되고 비공개로 시작해요',
};

const PHONE: VerifyRule = {
  kind: 'phone',
  differs: (input, saved) => input.trim() !== '' && !samePhone(input, saved),
  target: toE164,
  cta: '문자 코드 받기',
  invalid: '한국 휴대폰 번호를 입력해 주세요(예: 010-1234-5678)',
  noteChange:
    '이 번호로 문자 코드를 보내요. 인증하기 전에는 지금 번호가 그대로예요. 인증한 번호는 비공개로 시작해요',
  noteAdd: '이 번호로 문자 코드를 보내요. 인증하면 추가되고 비공개로 시작해요',
};

export const VERIFY_RULES = { email: EMAIL, phone: PHONE } as const;
