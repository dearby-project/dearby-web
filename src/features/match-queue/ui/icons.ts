// 디자인 시스템 아이콘 목록에 없는 시안 아이콘(시안 "맞춤 대기열" ㉒의 SVG 원문). 디자인 시스템 Svg로 그린다
const svg = (body: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

const SPARKLE =
  '<path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1-5.1-1.9 5.1-1.9z"/><path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>';

/** 카드의 태그 칩 아이콘 */
export const TAG_ICON = {
  eligibility: svg(
    '<path d="M2.5 9 12 4.5 21.5 9 12 13.5z"/><path d="M6.5 11v4.6c1.7 1.5 3.5 2.2 5.5 2.2s3.8-.7 5.5-2.2V11M21.5 9v5"/>',
  ),
  period: svg(
    '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.8h17M8 3v4M16 3v4"/>',
  ),
  free: svg(
    '<circle cx="12" cy="12" r="9"/><path d="M7.5 8.5 9.4 16l2.6-6.2 2.6 6.2 1.9-7.5M6.8 11.3h10.4"/>',
  ),
  benefit: svg(SPARKLE),
  field: svg(
    '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 10h17M3.5 15h17M9.5 4.5v15"/>',
  ),
};

/** 추천 이유 칩 아이콘: 팔로우 근거는 반짝이, 비슷한 프로그램은 하트 */
export const REASON_ICON = {
  follow: svg(SPARKLE),
  similar: svg(
    '<path d="M12 20s-7.6-4.5-7.6-10.1A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.6 2.6C19.6 15.5 12 20 12 20z"/>',
  ),
};

/** 마감 캡슐의 깃발 */
export const FLAG_ICON = svg(
  '<path d="M5.5 21V4.5"/><path d="M5.5 4.5h12l-2.5 4 2.5 4h-12"/>',
);
/** 상단 ⋯ */
export const MORE_ICON = svg(
  '<circle cx="5.5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="18.5" cy="12" r="1.6" fill="currentColor"/>',
);
/** 행동 줄: 건너뛰기 · 팔로우 */
export const SKIP_ICON = svg('<path d="M9 5.5 15.5 12 9 18.5"/>');
export const FOLLOW_ICON = svg(
  '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
);
