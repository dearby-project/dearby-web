import type { Metadata } from 'next';

// 연락처 탭(/contacts, 받은 명함 목록). 로그인해야 열리고 데이터는 화면에서 불러온다
export const metadata: Metadata = { title: '연락처' };

export { ContactsPage as default } from '@/views/cards';
