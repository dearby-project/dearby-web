'use client';

import { Segmented } from '@dearby/design-system';
import { useThemeMode, type ThemeMode } from '../model/store';

const MODES: readonly ThemeMode[] = ['system', 'light', 'dark'];
const LABELS: Record<ThemeMode, string> = { system: '시스템', light: '라이트', dark: '다크' };

/** 화면 모드 고르기(디자인 시스템 Segmented). */
export function ThemeModeToggle() {
  const mode = useThemeMode((state) => state.mode);
  const setMode = useThemeMode((state) => state.setMode);
  return <Segmented items={MODES} labels={LABELS} value={mode} onChange={setMode} label="화면 모드" className="w-[216px]" />;
}
