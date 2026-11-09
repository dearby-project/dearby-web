import { AuthCallbackPage } from '@/views/auth-callback';

// 애플 웹 방식에서 서버 콜백(/v1/auth/apple-web/callback)이 결과 code를 붙여 돌려보내는 주소(서버 dearby.apple.app-redirect-uri)
export default function AppleCallback() {
  return <AuthCallbackPage provider="apple" />;
}
