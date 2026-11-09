import { create } from 'zustand';

/**
 * 사용자가 누른 화면 모드. null이면 시스템 설정(prefers-color-scheme)을 따른다.
 * 메모리에만 둬서 같은 탭에서 페이지를 옮기는 동안만 남고, 새로 고치거나 다시 들어오면 다시 시스템을 따른다.
 */
export const useThemeOverride = create<{ dark: boolean | null }>()(() => ({
  dark: null,
}));
