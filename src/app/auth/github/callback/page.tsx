import type { Metadata } from 'next';

// GitHub 인가 뒤 돌아오는 주소(서버 GITHUB_REDIRECT_URIS·GitHub OAuth 앱 콜백 주소와 같은 값)
export const metadata: Metadata = { title: 'GitHub 연결' };

export { GitHubCallbackPage as default } from '@/views/github-callback';
