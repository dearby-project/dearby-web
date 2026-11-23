'use client';

import { DateHeader, Text } from '@dearby/design-system';
import { coreSeconds, dayHeading } from '@/shared/core';
import { dayOf } from '../lib/date';
import { dayTitle } from '../lib/moment';

/**
 * 목록의 날짜 소제목(홈 · 전체 목록 · 프로그램 화면): "11월 19일" 뒤에 흐린 "목요일", 올해가 아니면 앞에 해.
 * 모양은 디자인 시스템 DateHeader의 기본 조립(날짜 · 요일) 그대로이고 글자만 공용 코어가 정한 것을 놓는다(dayHeading).
 * day는 서울 날짜 `yyyy-MM-dd`, nowMin은 지금의 서울 벽시계 분. 읽을 수 없는 날짜면 그리지 않는다
 */
export function DayHeader({ day, nowMin }: { day: string; nowMin: number }) {
  const heading = dayHeading(day, coreSeconds(nowMin));
  if (!heading) return null;
  return (
    <DateHeader date={dayOf(day)}>
      <span>{heading.day}</span>
      <Text variant="caption" tone="muted" weight="regular">
        {heading.weekday}
      </Text>
    </DateHeader>
  );
}

/**
 * 내 활동 날짜 묶음의 소제목(계약 02): DayHeader와 같은 DateHeader 모양에 "오늘" · "내일" · "11월 25일 (수)" 한 글을 놓는다.
 * day가 null이면 다음 날짜가 없는 줄의 묶음이라 "날짜 없음"이다
 */
export function DayTitleHeader({
  day,
  nowMin,
}: {
  day: string | null;
  nowMin: number;
}) {
  const title = day === null ? '날짜 없음' : dayTitle(day, nowMin);
  if (!title) return null;
  // 글을 직접 놓아 날짜(date)는 쓰이지 않는다
  return (
    <DateHeader date={day === null ? new Date(0) : dayOf(day)}>
      <span>{title}</span>
    </DateHeader>
  );
}
