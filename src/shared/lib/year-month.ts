/** 연·월 고르기 값("2025"·"03"). 고르지 않은 칸은 빈 글자다 */
export type YearMonth = { year: string; month: string };

/** "2025-03" → { year: "2025", month: "03" }. null이면 둘 다 비운다 */
export const toYearMonth = (value: string | null): YearMonth => {
  const [year = '', month = ''] = value?.split('-') ?? [];
  return { year, month };
};

/** 둘 다 골랐으면 API 모양("2025-03"), 아니면 null */
export const formatYearMonth = ({ year, month }: YearMonth) =>
  year && month ? `${year}-${month}` : null;

/** 연도 목록의 가장 이른 해. 그보다 이른 값이 저장돼 있으면 목록에 더한다 */
const FIRST_YEAR = 2000;

/** 고를 수 있는 연도(올해부터 거꾸로). keep은 이미 고른 값이라 범위 밖이어도 남긴다 */
export function yearOptions(keep: string[]) {
  const current = new Date().getFullYear();
  const years = new Set(
    Array.from({ length: current - FIRST_YEAR + 1 }, (_, i) =>
      String(current - i),
    ),
  );
  keep.filter(Boolean).forEach((year) => years.add(year));
  return [...years].sort((a, b) => Number(b) - Number(a));
}
