import { create } from 'zustand';

/** 홈에서 고른 활동과 그 행이 있던 목록(mine: 내 활동, feed: 지원할 수 있는 활동 · 모집 예정인 활동) */
export type ActivitySelection = { id: string; from: 'mine' | 'feed' };

/**
 * 홈에서 고른 활동. 넓은 화면의 홈은 이 활동의 상세를 누른 행의 반대쪽 칸에 띄운다.
 * 화면 사이에서도 남아, 좁혀서 상세 화면(/activities/{id})으로 갔다가 다시 넓히면 그 행이 골라진 두 칸으로 돌아온다(시안 "접는 기기" 연속성).
 */
export const useActivitySelection = create<{
  selection: ActivitySelection | null;
}>()(() => ({ selection: null }));

export function selectActivity(selection: ActivitySelection | null) {
  useActivitySelection.setState({ selection });
}
