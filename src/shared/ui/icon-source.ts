// 디자인 시스템 아이콘 목록에 없는 시안 아이콘을 SVG 원문으로 둘 때 쓰는 틀. 디자인 시스템 Svg로 그린다
/** 시안 아이콘의 공통 속성(24 격자, 선 1.8)으로 감싼 SVG 원문 */
export const svgIcon = (body: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

/** 반짝이(시안 틀 ②의 대기열 카드 타일, ㉒의 이유 칩 · 태그 칩) */
export const SPARKLE_ICON = svgIcon(
  '<path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1-5.1-1.9 5.1-1.9z"/><path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
);

/** 더 보기 ⋯(시안 ㉙-p2 화면 머리 오른쪽 위) */
export const MORE_ICON = svgIcon(
  '<circle cx="5.5" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="18.5" cy="12" r="1.2" fill="currentColor"/>',
);

/** 차단(원에 빗금, 설정의 차단한 사람 줄) */
export const BLOCK_ICON = svgIcon(
  '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
);

/** 겹친 카드(홈 내 활동이 빌 때, #194: 앱의 활동 목록 · 카드 묶음과 같은 뜻) */
export const CARDS_ICON = svgIcon(
  '<rect x="3" y="9" width="15" height="11" rx="2"/><path d="M7 9V6.5A1.5 1.5 0 0 1 8.5 5h11A1.5 1.5 0 0 1 21 6.5v8a1.5 1.5 0 0 1-1.5 1.5H18"/><path d="M6.5 13.5h8M6.5 16.5h5"/>',
);

/** 받은 편지함(홈 지원할 수 있는 활동이 빌 때, #194) */
export const INBOX_ICON = svgIcon(
  '<path d="M3.5 13.5 6.4 6a1.5 1.5 0 0 1 1.4-1h8.4a1.5 1.5 0 0 1 1.4 1l2.9 7.5V18a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18z"/><path d="M3.5 13.5h4.3l1.4 2.2h5.6l1.4-2.2h4.3"/>',
);

/** 달력과 시계(홈 모집 예정인 활동이 빌 때, #194) */
export const CALENDAR_CLOCK_ICON = svgIcon(
  '<path d="M11 20H5.5A1.5 1.5 0 0 1 4 18.5v-12A1.5 1.5 0 0 1 5.5 5h13A1.5 1.5 0 0 1 20 6.5V10M4 9.5h16M8.5 3v4M15.5 3v4"/><circle cx="17" cy="17" r="4"/><path d="M17 15.2V17l1.2 1"/>',
);
