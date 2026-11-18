import type { Metadata } from 'next';

// QR 탭(/qr, 내 QR). 로그인해야 열리고 데이터는 화면에서 불러온다. 옛 주소 /cards/mine은 next.config.ts가 여기로 넘긴다
export const metadata: Metadata = { title: 'QR' };

export { QrPage as default } from '@/views/cards';
