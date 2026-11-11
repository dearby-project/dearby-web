'use client';

import type { ComponentProps } from 'react';
import { Icon } from '@dearby/design-system';
import type { YearMonth } from '../lib/year-month';

const MONTHS = Array.from({ length: 12 }, (_, i) =>
  String(i + 1).padStart(2, '0'),
);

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
              {Number(month)}월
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
