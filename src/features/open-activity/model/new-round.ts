'use client';

import { useState } from 'react';
import { flattenActivities, useProgramActivities } from '@/entities/activity';

/** 새 회차에 옮길 항목 */
export type CopyItems = { schedules: boolean; capacity: boolean };

/**
 * 새 회차 열기 시트(시안 ㉙-p3)의 흐름: 그 프로그램의 회차 가운데 복제할 것 하나(처음은 맨 앞 회차)와 옮길 항목(일정 · 정원)을 고른다.
 * 회차가 하나도 없으면 고를 것 없이 빈 폼으로 간다
 */
export function useNewRound(programId: string) {
  const list = useProgramActivities(programId);
  const activities = flattenActivities(list.data);
  const [picked, setPicked] = useState<string | null>(null);
  // 옮길 항목(일정 · 정원). 둘 다 켜고 시작한다
  const [include, setInclude] = useState<CopyItems>({
    schedules: true,
    capacity: true,
  });
  const source =
    activities.find((activity) => activity.id === picked) ?? activities[0];
  return {
    activities,
    loading: list.isPending,
    failed: list.isError && !list.data,
    retry: () => void list.refetch(),
    source,
    pick: setPicked,
    include,
    setInclude: (key: keyof CopyItems, on: boolean) =>
      setInclude((current) => ({ ...current, [key]: on })),
  };
}

export type NewRound = ReturnType<typeof useNewRound>;
