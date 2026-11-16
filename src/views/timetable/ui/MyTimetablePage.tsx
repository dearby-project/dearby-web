'use client';

import { WeekTimetable } from '@/features/timetable';
import { AppShell } from '@/widgets/app-shell';

/** 내 시간표(/timetable, 로그인해야 열린다): 홈의 "오늘 시간표" · "오늘 일정 더 보기"로 온다 */
export function MyTimetablePage() {
  return (
    <AppShell active="home" title="내 시간표">
      <WeekTimetable />
    </AppShell>
  );
}
