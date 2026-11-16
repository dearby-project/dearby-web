import type { ReceivedCardSummary } from '@/entities/card';

const day = new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  timeZone: 'Asia/Seoul',
});

/** 만난 날(서울 날짜): "2026년 11월 16일" */
export const metDay = (metAt: string) => day.format(new Date(metAt));

/** 만난 곳 한 줄: "활동 이름 · 2026년 11월 16일". 활동 밖에서 만났거나 activity를 끄면 날짜만 */
export const metLine = (
  { activity, metAt }: Pick<ReceivedCardSummary, 'activity' | 'metAt'>,
  { activity: withActivity = true } = {},
) =>
  [withActivity ? activity?.name : undefined, metDay(metAt)]
    .filter(Boolean)
    .join(' · ');
