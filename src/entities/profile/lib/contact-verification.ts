import { ApiError, numberField } from '@/shared/api';
import { FirebaseDisabled, firebaseErrorCode } from '@/shared/lib';

// 이메일 · 휴대폰 인증(서버 docs/api/phone-verification.md · email-verification.md)의 종류, 오류 판정, 화면 문장.
// 서버 오류 code는 종류 이름으로 시작한다(EMAIL_… · PHONE_…). Firebase 오류는 auth/… code로 온다

export type VerifyKind = 'email' | 'phone';

const NOUN: Record<VerifyKind, string> = { email: '이메일', phone: '전화번호' };

/** "지금은 이메일을 바꿀 수 없어요": 인증 서비스를 쓸 수 없어(설정 없음 · 서버가 꺼 둠) 바꾸기를 막는다 */
export const cannotChange = (kind: VerifyKind) =>
  `지금은 ${kind === 'email' ? '이메일을' : '전화번호를'} 바꿀 수 없어요`;

const PREFIX: Record<VerifyKind, string> = { email: 'EMAIL', phone: 'PHONE' };

/** 서버의 `{종류}_{이름}` code인지 */
export const serverCode = (error: unknown, kind: VerifyKind, name: string) =>
  error instanceof ApiError && error.code === `${PREFIX[kind]}_${name}`;

/** 고치기가 인증으로만 바꿀 수 있는 연락처를 바꾸려 한 400의 code(이메일 · 전화) */
export const CHANGE_CODES = [
  'EMAIL_CHANGE_REQUIRES_VERIFICATION',
  'PHONE_CHANGE_REQUIRES_VERIFICATION',
];

export const isChangeConflict = (error: unknown) =>
  error instanceof ApiError &&
  error.code !== undefined &&
  CHANGE_CODES.includes(error.code);

/** 이미 인증한 값이라 거절됐다(409) */
export const isAlreadyVerified = (error: unknown, kind: VerifyKind) =>
  serverCode(error, kind, 'ALREADY_VERIFIED');

/** 429에서 다시 할 수 있을 때까지 남은 초(정수, 올림). 아니면 undefined */
export const retryAfterSeconds = (error: unknown) => {
  const seconds = numberField(error, 'retryAfterSeconds');
  return error instanceof ApiError &&
    error.status === 429 &&
    seconds !== undefined
    ? Math.max(1, Math.ceil(seconds))
    : undefined;
};

/** "42초", "12분", "3시간"(큰 단위로 올림. 종류마다 하루 5번 제한이면 시간 단위로 온다) */
export const waitLabel = (seconds: number) =>
  seconds < 60
    ? `${seconds}초`
    : seconds < 3600
      ? `${Math.ceil(seconds / 60)}분`
      : `${Math.ceil(seconds / 3600)}시간`;

/**
 * 서버가 ID 토큰을 받고도 끝내지 못한 일시 장애라 같은 토큰으로 다시 보낼 수 있다: 연결 실패, 502(서버가 Firebase 공개 키를 받지 못함).
 * 그 밖의 오류는 끝난 일이라 처음부터 다시 해야 한다
 */
export const isRetriableSubmit = (error: unknown) =>
  error instanceof ApiError ? error.status === 502 : !firebaseErrorCode(error);

const FIREBASE_MESSAGES: Record<string, string> = {
  'auth/invalid-phone-number': '전화번호 형식이 맞지 않아요',
  'auth/missing-phone-number': '전화번호를 입력해 주세요',
  'auth/invalid-email': '이메일 주소가 맞지 않아요',
  'auth/invalid-verification-code': '코드가 맞지 않아요',
  'auth/missing-verification-code': '코드를 입력해 주세요',
  'auth/code-expired': '코드가 만료됐어요. 새 코드를 받아 주세요',
  'auth/session-expired': '코드가 만료됐어요. 새 코드를 받아 주세요',
  'auth/too-many-requests': '요청이 너무 많아요. 잠시 뒤 다시 시도해 주세요',
  'auth/quota-exceeded': '오늘은 더 보낼 수 없어요. 내일 다시 시도해 주세요',
  'auth/captcha-check-failed': '사람인지 확인하지 못했어요. 다시 시도해 주세요',
  'auth/invalid-app-credential':
    '사람인지 확인하지 못했어요. 다시 시도해 주세요',
  'auth/missing-app-credential':
    '사람인지 확인하지 못했어요. 다시 시도해 주세요',
  'auth/network-request-failed': '인터넷 연결을 확인하고 다시 시도해 주세요',
  'auth/operation-not-allowed': '지금은 이 방법으로 인증할 수 없어요',
  'auth/unauthorized-continue-uri': '이 주소에서는 인증 메일을 보낼 수 없어요',
  'auth/invalid-continue-uri': '이 주소에서는 인증 메일을 보낼 수 없어요',
  'auth/missing-continue-uri': '이 주소에서는 인증 메일을 보낼 수 없어요',
  'auth/timeout': '시간이 지났어요. 다시 시도해 주세요',
  'auth/user-disabled': '이 계정으로는 인증할 수 없어요',
};

/** 이메일 링크가 만료됐거나 이미 쓰였다(Firebase는 둘을 다른 code로 준다) */
export const isLinkGone = (error: unknown) => {
  const code = firebaseErrorCode(error);
  return (
    code === 'auth/invalid-action-code' || code === 'auth/expired-action-code'
  );
};

/** 링크로 로그인할 때 입력한 주소가 링크를 보낸 주소와 맞지 않다 */
export const isWrongLinkEmail = (error: unknown) =>
  firebaseErrorCode(error) === 'auth/invalid-email';

/**
 * 인증하다 난 오류의 화면 문장(Firebase · 서버 · 연결 실패). 모르는 오류는 일반 문장이다.
 * 서버의 400 TOKEN 오류들은 문자 · 링크 인증을 처음부터 다시 해야 한다는 뜻이다
 */
export function verifyErrorMessage(kind: VerifyKind, error: unknown) {
  const noun = NOUN[kind];
  if (error instanceof FirebaseDisabled) return cannotChange(kind);
  const code = firebaseErrorCode(error);
  if (code) {
    if (isLinkGone(error))
      return '링크가 만료됐거나 이미 쓰였어요. 프로필 수정에서 인증 메일을 다시 받아 주세요';
    return FIREBASE_MESSAGES[code] ?? '인증하지 못했어요. 다시 시도해 주세요';
  }
  if (error instanceof ApiError) {
    if (
      serverCode(error, kind, 'TOKEN_INVALID') ||
      serverCode(error, kind, 'TOKEN_ALREADY_USED')
    )
      return `인증을 확인하지 못했어요. ${noun} 인증을 처음부터 다시 해 주세요`;
    if (error.code === 'PHONE_NUMBER_NOT_SUPPORTED')
      return '한국 휴대폰 번호만 인증할 수 있어요';
    if (isAlreadyVerified(error, kind))
      return kind === 'email'
        ? '이미 인증한 이메일이에요'
        : '이미 인증한 전화번호예요';
    const wait = retryAfterSeconds(error);
    if (wait !== undefined)
      return `오늘은 더 인증할 수 없어요. ${waitLabel(wait)} 뒤에 다시 해 주세요`;
    if (error.code === 'PROFILE_NOT_FOUND')
      return '프로필을 먼저 만들어 주세요';
    if (serverCode(error, kind, 'VERIFICATION_DISABLED'))
      return cannotChange(kind);
    if (error.status === 502)
      return '인증 서버가 잠시 응답하지 않아요. 잠시 뒤 다시 시도해 주세요';
    if (error.status === 400 && error.detail) return error.detail;
  }
  return '인증하지 못했어요. 다시 시도해 주세요';
}
