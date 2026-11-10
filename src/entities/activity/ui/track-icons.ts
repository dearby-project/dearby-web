import { svgIcon } from '@/shared/ui';
import type { TrackIcon } from '../model/activity';

// 구분 묶음의 아이콘(서버 icon 키 → 시안 아이콘). 학교(캠퍼스)와 갈림길(트랙)은 시안 "홈 탭" 구분 줄의 SVG 원문이고,
// 나머지 넷(핀 · 겹친 층 · 서류 가방 · 책)은 같은 격자(24, 선 1.8)로 그렸다. 서버가 주지 않았거나 모르는 키는 갈림길이다
const FORK = svgIcon(
  '<path d="M12 21v-6.5M12 14.5 6.5 9V4M12 14.5 17.5 9V4M4.3 6.2 6.5 4l2.2 2.2M15.3 6.2 17.5 4l2.2 2.2"/>',
);

const ICONS: Record<TrackIcon, string> = {
  FORK,
  SCHOOL: svgIcon(
    '<path d="M3 9.5 12 4l9 5.5"/><path d="M5 10v9M9.7 10v9M14.3 10v9M19 10v9M3 19.5h18"/>',
  ),
  PIN: svgIcon(
    '<path d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 0 0-13 0c0 5.4 6.5 11 6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  ),
  LAYERS: svgIcon(
    '<path d="M12 4 3.5 8.5 12 13l8.5-4.5z"/><path d="M3.5 12.5 12 17l8.5-4.5M3.5 16.5 12 21l8.5-4.5"/>',
  ),
  BRIEFCASE: svgIcon(
    '<rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M9 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v1.5M3.5 13h17"/>',
  ),
  BOOK: svgIcon(
    '<path d="M5 4.5h10.5A2.5 2.5 0 0 1 18 7v13H7.5A2.5 2.5 0 0 1 5 17.5z"/><path d="M5 17.5A2.5 2.5 0 0 1 7.5 15H18"/>',
  ),
};

export const trackIconOf = (icon: string | null) =>
  ICONS[icon as TrackIcon] ?? FORK;
