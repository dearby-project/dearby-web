import type { Metadata } from 'next';

// 내용은 빌드(프리렌더) 때 node_modules에서 읽는다. 요청 때 그리게 되면 빌드가 실패하도록 'error'로 둔다
export const dynamic = 'error';

export const metadata: Metadata = { title: '오픈소스 라이선스 · Dearby' };

export { LicensesPage as default } from '@/views/licenses';
