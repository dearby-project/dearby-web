import type { Metadata } from 'next';

// 디스코드 인가 뒤 돌아오는 주소(features/auth/config.ts DISCORD_CALLBACK_PATH)
export const metadata: Metadata = { title: '디스코드 연결' };

export { DiscordCallbackPage as default } from '@/views/auth-callback';
