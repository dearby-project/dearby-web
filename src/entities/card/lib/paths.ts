// 명함 화면의 웹 주소(2026-11-17 계약 "QR 교환": 명함 탭을 QR · 연락처로 나눴다). 옛 주소(/cards/mine · /cards/manage · /cards/received)는
// next.config.ts의 redirects가 여기로 넘긴다. 게스트 화면(/guest/cards)과 교환(/x) · 이어받기(/claim)는 그대로다

/** QR 탭: 내 QR */
export const QR_PATH = '/qr';
/** 연락처 탭: 받은 명함 목록 */
export const CONTACTS_PATH = '/contacts';
/** 받은 명함 하나(건넨 기록 id) */
export const contactPath = (id: string) =>
  `${CONTACTS_PATH}/${encodeURIComponent(id)}`;
/** 내 명함(명함 관리): QR 탭 오른쪽 위와 내 프로필에서 들어간다 */
export const MY_CARDS_PATH = '/cards';
/** 내 명함 하나 고치기 */
export const myCardPath = (id: string) =>
  `${MY_CARDS_PATH}/${encodeURIComponent(id)}`;
