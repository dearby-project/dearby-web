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
