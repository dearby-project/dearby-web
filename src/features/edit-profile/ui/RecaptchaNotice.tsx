import { Text } from '@dearby/design-system';

/**
 * 문자 인증의 보이지 않는 reCAPTCHA 안내. 배지는 숨기고(globals.css) 그 조건으로 Google이 요구하는 보호 문구와
 * 개인정보처리방침 · 서비스 약관 링크를 사용자 흐름 안에 보인다
 */
export function RecaptchaNotice() {
  return (
    <Text variant="caption" tone="muted" className="px-1">
      이 사이트는 reCAPTCHA로 보호되며 Google{' '}
      <a
        href="https://policies.google.com/privacy"
        target="_blank"
        rel="noopener noreferrer"
        className="underline"
      >
        개인정보처리방침
      </a>
      과{' '}
      <a
        href="https://policies.google.com/terms"
        target="_blank"
        rel="noopener noreferrer"
        className="underline"
      >
        서비스 약관
      </a>
      이 적용돼요
    </Text>
  );
}
