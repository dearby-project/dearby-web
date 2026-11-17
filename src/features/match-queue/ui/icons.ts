import { SPARKLE_ICON, svgIcon } from '@/shared/ui';

// 디자인 시스템 아이콘 목록에 없는 시안 아이콘(시안 "맞춤 대기열" ㉒의 SVG 원문). 디자인 시스템 Svg로 그린다
/** 카드의 칩 아이콘(활동 기간 · 분야. eligibility · free · benefit은 칸이 생기면 쓴다) */
export const TAG_ICON = {
  eligibility: svgIcon(
    '<path d="M2.5 9 12 4.5 21.5 9 12 13.5z"/><path d="M6.5 11v4.6c1.7 1.5 3.5 2.2 5.5 2.2s3.8-.7 5.5-2.2V11M21.5 9v5"/>',
  ),
  period: svgIcon(
    '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.8h17M8 3v4M16 3v4"/>',
  ),
  free: svgIcon(
    '<circle cx="12" cy="12" r="9"/><path d="M7.5 8.5 9.4 16l2.6-6.2 2.6 6.2 1.9-7.5M6.8 11.3h10.4"/>',
  ),
  benefit: SPARKLE_ICON,
  field: svgIcon(
    '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 10h17M3.5 15h17M9.5 4.5v15"/>',
  ),
};

/** 마감 캡슐의 깃발 */
export const FLAG_ICON = svgIcon(
  '<path d="M5.5 21V4.5"/><path d="M5.5 4.5h12l-2.5 4 2.5 4h-12"/>',
);
/** 상단 ⋯ */
export const MORE_ICON = svgIcon(
  '<circle cx="5.5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="18.5" cy="12" r="1.6" fill="currentColor"/>',
);
/** 행동 줄: 건너뛰기 */
export const SKIP_ICON = svgIcon('<path d="M9 5.5 15.5 12 9 18.5"/>');
