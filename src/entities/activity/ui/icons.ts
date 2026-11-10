// 디자인 시스템 아이콘 목록에 없는 시안 아이콘(시안 "홈 탭" 구분 줄의 SVG 원문). 디자인 시스템 Svg로 그린다
const svg = (body: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

/** 구분 줄 아이콘: 캠퍼스(학교) · 트랙(갈림길) */
export const BUNDLE_ICON = {
  campus: svg(
    '<path d="M3 9.5 12 4l9 5.5"/><path d="M5 10v9M9.7 10v9M14.3 10v9M19 10v9M3 19.5h18"/>',
  ),
  track: svg(
    '<path d="M12 21v-6.5M12 14.5 6.5 9V4M12 14.5 17.5 9V4M4.3 6.2 6.5 4l2.2 2.2M15.3 6.2 17.5 4l2.2 2.2"/>',
  ),
};
