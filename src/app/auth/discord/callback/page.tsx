import { AuthCallbackPage } from '@/views/auth-callback';

// 디스코드 인가 뒤 돌아오는 주소(features/auth/config.ts DISCORD_CALLBACK_PATH)
export default function DiscordCallback() {
  return <AuthCallbackPage provider="discord" />;
}
