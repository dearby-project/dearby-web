const pad = (n: number) => String(n).padStart(2, '0');

/** 'yyyy-MM-dd' → 달력의 그날(기기 시간대의 자정). 고른 달력 날짜를 그대로 서울 날짜로 보낸다 */
export const dateOf = (text: string) => {
  if (!text) return undefined;
  const [year, month, day] = text.split('-').map(Number);
  return new Date(year, month - 1, day);
};

/** 달력에서 고른 날 → 'yyyy-MM-dd' */
export const textOf = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
