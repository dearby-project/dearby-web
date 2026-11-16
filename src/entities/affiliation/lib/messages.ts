import { ApiError } from '@/shared/api';

// 소속 인증 · 활동 등록 · 동아리 요청의 서버 오류 문장(dearby-server docs/api/affiliation.md)

/** 소속 인증(POST /v1/affiliations)의 서버 오류. 모르는 것은 undefined(부르는 쪽이 이메일 인증의 문장을 쓴다) */
export function affiliationErrorText(error: unknown): string | undefined {
  if (!(error instanceof ApiError)) return undefined;
  switch (error.code) {
    case 'EMAIL_DOMAIN_MISMATCH':
      return '이 조직의 메일 주소가 아니에요. 조직이나 상위 조직의 메일 주소로 인증해 주세요';
    case 'ORGANIZATION_NOT_LEAF':
      return '학과 · 팀처럼 가장 아래 조직을 골라 주세요';
    case 'ORGANIZATION_HAS_NO_DOMAIN':
      return '이 조직은 아직 메일로 인증할 수 없어요';
    case 'CLUB_USES_PARTICIPATION':
      return '동아리는 메일 대신 활동 참가 기록으로 소속이 돼요';
    case 'EMAIL_VERIFICATION_DISABLED':
      return '지금은 소속을 인증할 수 없어요';
    default:
      return undefined;
  }
}

/** 활동 등록(PUT · DELETE /v1/programs/{id}/registration)의 실패 문장 */
export function registrationErrorText(error: unknown) {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'REGISTRATION_LOCKED':
        return '신청이나 담기가 생긴 뒤에는 등록한 조직을 바꾸거나 뗄 수 없어요';
      case 'NOT_AFFILIATED':
        return '지금 소속된 조직에만 등록할 수 있어요. 설정 › 소속에서 인증해 주세요';
      case 'ORGANIZATION_NOT_LEAF':
        return '학과 · 팀처럼 가장 아래 조직에만 등록할 수 있어요';
      case 'ORGANIZATION_PROGRAM':
        return '조직이 연 프로그램은 등록하지 않아요';
    }
    if (error.status === 403)
      return '프로그램을 고칠 수 있는 사람만 바꿀 수 있어요';
    if (error.detail) return error.detail;
  }
  return '바꾸지 못했어요. 다시 시도해 주세요';
}
