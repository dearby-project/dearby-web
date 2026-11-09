'use client';

import { useEffect } from 'react';
import { storedThemeMode, useThemeMode } from '../model/store';

/**
 * 화면 모드를 문서 루트의 .dk로 옮긴다. 처음에 저장한 값을 읽고, 시스템이면 시스템 설정이 바뀔 때 바로 따라간다.
 * 다른 탭에서 고르면(storage 이벤트) 이 탭도 따라간다
 */
export function ThemeModeSync() {
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const { mode } = useThemeMode.getState();
      document.documentElement.classList.toggle(
        'dk',
        mode === 'system' ? media.matches : mode === 'dark',
      );
    };
    const load = () => useThemeMode.setState({ mode: storedThemeMode() });
    const unsubscribe = useThemeMode.subscribe(apply);
    load();
    media.addEventListener('change', apply);
    addEventListener('storage', load);
    return () => {
      unsubscribe();
      media.removeEventListener('change', apply);
      removeEventListener('storage', load);
    };
  }, []);
  return null;
}
