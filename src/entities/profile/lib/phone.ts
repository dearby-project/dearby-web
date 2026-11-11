// 한국 휴대폰 번호 변환(서버 docs/api/phone-verification.md): 인증한 번호는 Firebase가 준 E.164(+821012345678)로 저장되고,
// 직접 넣은 옛 번호는 국내 표기 그대로다. 화면은 국내 표기로 보이고, 프로필 고치기에는 받은 값을 그대로 보낸다

/** 010(뒤 8자리)과 011 · 016 · 017 · 018 · 019(뒤 7~8자리)만 휴대폰으로 본다 */
const MOBILE = /^(10\d{8}|1[16789]\d{7,8})$/;

/**
 * 입력(010-1234-5678, 01012345678, +82 10 1234 5678, +82 010 …)을 E.164로 바꾼다. 한국 휴대폰이 아니면 null.
 * 숫자 · 공백 · 하이픈 · 점 · 괄호만 받는다
 */
export function toE164(input: string) {
  const text = input.trim();
  if (!/^\+?[\d\s\-.()]+$/.test(text)) return null;
  const digits = text.replace(/\D/g, '');
  let national: string;
  if (text.startsWith('+')) {
    if (!digits.startsWith('82')) return null;
    national = digits.slice(2);
  } else if (digits.startsWith('0')) national = digits;
  else if (digits.startsWith('82')) national = digits.slice(2);
  else return null;
  // 국제 형식에 국내 앞자리 0을 붙여 쓰는 경우(+82 010 …)
  if (national.startsWith('0')) national = national.slice(1);
  return MOBILE.test(national) ? `+82${national}` : null;
}

/** 보일 값: +82로 시작하면 국내 표기(010-1234-5678)로, 아니면 그대로 */
export function phoneDisplay(value: string) {
  if (!value.startsWith('+82')) return value;
  const national = `0${value.slice(3)}`;
  if (!/^\d{10,11}$/.test(national)) return value;
  return national.length === 11
    ? `${national.slice(0, 3)}-${national.slice(3, 7)}-${national.slice(7)}`
    : `${national.slice(0, 3)}-${national.slice(3, 6)}-${national.slice(6)}`;
}

/** 두 입력이 같은 번호인지(표기가 달라도 E.164가 같으면 같다) */
export const samePhone = (a: string, b: string) => {
  const left = toE164(a);
  return a === b || (left !== null && left === toE164(b));
};
