import type { Metadata } from 'next';

// 내 명함(/cards, 명함 관리). 로그인해야 열린다. QR 탭 오른쪽 위와 내 프로필에서 들어온다. 옛 주소 /cards/manage는 next.config.ts가 여기로 넘긴다
export const metadata: Metadata = { title: '내 명함' };

export { ManageCardsPage as default } from '@/views/cards';
