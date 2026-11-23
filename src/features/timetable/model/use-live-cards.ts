'use client';

import { useEffect, useMemo } from 'react';
import { nowMinute } from '@/entities/activity';
import { seoulToday, useTodayTimetable } from '@/entities/timetable';
import { useNow } from '@/shared/lib';
import {
  loadLiveChoices,
  setLive,
  useLiveChoices,
  watchLiveChoices,
} from './live-choices';
import {
  livePlans,
  openPlans,
  shownPlans,
  type LiveChoices,
} from './live-plan';

const NONE: LiveChoices = { on: [], off: [] };

/**
 * 홈의 LIVE 토글 상태 한 곳(계약 02 "Live 카드"): 내 활동 줄의 알약과 맨 위 Live 카드가 같이 바뀐다.
 * cards는 지금 Live 카드로 보일 활동(진행 중인 것, 곧 시작하는 것 순), toggleable은 오늘 일정이 남은 활동(LIVE 토글을 둘 수 있는 활동),
 * shown은 지금 켜진 활동의 id. toggle은 켜진 것이면 끄고 꺼진 것이면 켠다
 */
export function useLiveCards() {
  const { data } = useTodayTimetable();
  const now = useNow(60_000);
  const nowMin = nowMinute(now);
  const day = data?.date || seoulToday(now);
  useEffect(() => {
    loadLiveChoices(day);
    return watchLiveChoices(day);
  }, [day]);
  const stored = useLiveChoices();
  const choices = stored.day === day ? stored : NONE;
  const plans = useMemo(
    () => livePlans(data?.cards ?? [], nowMin),
    [data, nowMin],
  );
  const cards = useMemo(
    () => shownPlans(plans, choices, nowMin),
    [plans, choices, nowMin],
  );
  const shown = useMemo(
    () => new Set(cards.map((plan) => plan.activityId)),
    [cards],
  );
  const toggleable = useMemo(
    () => new Set(openPlans(plans).map((plan) => plan.activityId)),
    [plans],
  );
  return {
    cards,
    shown,
    toggleable,
    nowMin,
    toggle: (activityId: string) =>
      setLive(day, activityId, !shown.has(activityId)),
  };
}
