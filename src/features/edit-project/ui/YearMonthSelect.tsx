'use client';

import type { ComponentProps } from 'react';
import { Icon } from '@dearby/design-system';

/** 연·월 고르기 값. 고르지 않은 칸은 빈 글자다(월은 "3"처럼 앞 0 없이) */
export type YearMonth = { year: string; month: string };

/** "2025-03" → { year: "2025", month: "3" }. null이면 둘 다 비운다 */
export const toYearMonth = (value: string | null): YearMonth => {
  if (!value) return { year: '', month: '' };
  const [year, month] = value.split('-');
  return { year, month: String(Number(month)) };
};

/** 둘 다 골랐으면 API 모양("2025-03"), 아니면 null */
export const formatYearMonth = ({ year, month }: YearMonth) =>
  year && month ? `${year}-${month.padStart(2, '0')}` : null;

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

const MONTHS = Array.from({ length: 12 }, (_, i) => String(i + 1));

/**
 * 연·월 고르기(시안 ㉙-u2의 네이티브 월 피커): 연도·월 네이티브 select 두 개. type="month"는 Safari(macOS)·Firefox가
 * 글자 입력으로 떨어져 쓰지 않는다. select는 iOS·Android에서 시스템 고르기(휠·목록)로 열린다.
 * empty는 연도를 고르지 않았을 때의 글자다: 시작은 "연도"(꼭 고른다), 끝은 "진행 중"(비우면 진행 중, 연도를 고르면 월도 고른다)
 */
export function YearMonthSelect({
  id,
  label,
  value,
  onChange,
  years,
  empty,
  required,
}: {
  id: string;
  label: string;
  value: YearMonth;
  onChange: (value: YearMonth) => void;
  years: string[];
  empty: string;
  required?: boolean;
}) {
  return (
    <div className="flex items-center gap-4">
      <NativeSelect
        id={id}
        aria-label={`${label} 연도`}
        value={value.year}
        required={required}
        onChange={(event) =>
          onChange({
            year: event.target.value,
            month: event.target.value ? value.month : '',
          })
        }
      >
        <option value="" disabled={required}>
          {empty}
        </option>
        {years.map((year) => (
          <option key={year} value={year}>
            {year}년
          </option>
        ))}
      </NativeSelect>
      {(required || value.year) && (
        <NativeSelect
          aria-label={`${label} 월`}
          value={value.month}
          required
          onChange={(event) =>
            onChange({ ...value, month: event.target.value })
          }
        >
          <option value="" disabled>
            월
          </option>
          {MONTHS.map((month) => (
            <option key={month} value={month}>
              {month}월
            </option>
          ))}
        </NativeSelect>
      )}
    </div>
  );
}

/** 묶음 목록 행 오른쪽 값처럼 보이는 네이티브 select. 아직 고르지 않은 칸(필수인데 빈 값)은 흐리게 */
function NativeSelect(props: ComponentProps<'select'>) {
  return (
    <span className="relative inline-flex items-center">
      <select
        {...props}
        className="cursor-pointer appearance-none rounded-sm bg-transparent py-1 pr-5 text-body-lg text-foreground outline-none invalid:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
      />
      <Icon
        name="chevronDown"
        className="pointer-events-none absolute right-0 size-4 text-muted-foreground"
      />
    </span>
  );
}
