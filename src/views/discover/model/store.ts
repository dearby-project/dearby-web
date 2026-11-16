import { create } from 'zustand';

/**
 * 발견의 찾기 상태: 검색어와 고른 분야. 화면 밖에 두어 활동 상세에 다녀와도 보던 목록이 그대로다(새로 고치면 처음으로)
 */
export const useDiscover = create<{ query: string; fieldId: string | null }>()(
  () => ({ query: '', fieldId: null }),
);

export const setDiscoverQuery = (query: string) =>
  useDiscover.setState({ query });

/** 고른 분야를 다시 누르면 푼다 */
export const toggleDiscoverField = (fieldId: string) =>
  useDiscover.setState((state) => ({
    fieldId: state.fieldId === fieldId ? null : fieldId,
  }));
