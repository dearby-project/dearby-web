/** 서버가 보는 모양과 같은 정도: 공백과 @가 없는 앞부분, @, 점이 든 도메인. 실제로 받는 주소인지는 서버도 확인하지 않는다 */
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;

export const isEmailShape = (email: string) => EMAIL_SHAPE.test(email);

/** 서버 길이 제한(docs/api/inquiry.md): 이메일 254자, 내용 2000자 */
export const EMAIL_MAX = 254;
export const CONTENT_MAX = 2000;
