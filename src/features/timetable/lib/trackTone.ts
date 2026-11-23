import type { TimetableFlow } from '../model/timetable-flow';

/**
 * 트랙 색(계약 02 "격자의 모양은 1세대 시간표를 따릅니다"): 열 순서대로 청록 · 남색 · 주황 · 분홍 · 연두 · 보라, 일곱째부터 되풀이.
 * 디자인 시스템에 범주 색 토큰이 아직 없어 시간표 안의 상수로 둔다. 라이트는 파스텔 면 + 진한 글, 다크는 밝은 색 20% 면 + 옅은 글.
 * iOS · Android도 같은 값을 쓴다(Tailwind가 읽도록 클래스 이름은 통째로 적는다)
 */
const TRACK_PILLS = [
  'bg-[#ccfbf1] text-[#134e4a] dark:bg-[#2dd4bf]/20 dark:text-[#ccfbf1]',
  'bg-[#e0e7ff] text-[#312e81] dark:bg-[#818cf8]/20 dark:text-[#e0e7ff]',
  'bg-[#ffedd5] text-[#7c2d12] dark:bg-[#fb923c]/20 dark:text-[#ffedd5]',
  'bg-[#fce7f3] text-[#831843] dark:bg-[#f472b6]/20 dark:text-[#fce7f3]',
  'bg-[#ecfccb] text-[#365314] dark:bg-[#a3e635]/20 dark:text-[#ecfccb]',
  'bg-[#f3e8ff] text-[#581c87] dark:bg-[#c084fc]/20 dark:text-[#f3e8ff]',
] as const;

/** 열 순서(0부터)의 알약 색 클래스 */
export const trackPill = (index: number) =>
  TRACK_PILLS[
    ((index % TRACK_PILLS.length) + TRACK_PILLS.length) % TRACK_PILLS.length
  ];

/** 트랙 id의 열 순서: 그 장의 열, 없으면 활동의 트랙 순서, 그래도 없으면 0 */
export function trackIndexOf(flow: TimetableFlow, trackId: string) {
  const column = flow.columns.findIndex((item) => item.id === trackId);
  if (column >= 0) return column;
  const all = [...flow.trackNames.keys()].indexOf(trackId);
  return all >= 0 ? all : 0;
}
