import { create } from 'zustand';

/** 화면 모드. system이면 시스템 설정(prefers-color-scheme)을 따른다 */
export type ThemeMode = 'system' | 'light' | 'dark';

/** 고른 값을 두는 localStorage 키. 첫 그림 전 스크립트(ThemeModeScript)도 이 키를 읽는다 */
export const THEME_MODE_KEY = 'dearby-theme-mode';

export const THEME_MODE_LABEL: Record<ThemeMode, string> = {
  system: '시스템',
  light: '라이트',
  dark: '다크',
};

/**
 * 고른 화면 모드(기본 시스템). 바꾸는 곳은 설정 › 화면 모드뿐이다(화면 머리 토글은 사용자 결정으로 뺐다, #39).
 * 서버가 그릴 때는 저장한 값을 모르니 시스템으로 두고, 브라우저에서 ThemeModeSync가 저장한 값을 읽어 넣는다
 */
export const useThemeMode = create<{ mode: ThemeMode }>()(() => ({
  mode: 'system',
}));

/** 저장한 화면 모드. 없거나 읽지 못하면(저장소를 막은 브라우저 등) 시스템 */
export function storedThemeMode(): ThemeMode {
  try {
    const mode = localStorage.getItem(THEME_MODE_KEY);
    return mode === 'light' || mode === 'dark' ? mode : 'system';
  } catch {
    return 'system';
  }
}

/** 화면 모드를 바꾸고 기억한다. 저장하지 못해도 지금 탭에서는 바뀐다 */
export function setThemeMode(mode: ThemeMode) {
  useThemeMode.setState({ mode });
  try {
    if (mode === 'system') localStorage.removeItem(THEME_MODE_KEY);
    else localStorage.setItem(THEME_MODE_KEY, mode);
  } catch {}
}
