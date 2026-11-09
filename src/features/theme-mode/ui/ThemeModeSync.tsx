'use client';

import { useEffect } from 'react';
import { useThemeOverride } from '../model/store';

/** 화면 모드를 문서 루트의 .dk로 옮긴다. 누르지 않은 동안에는 시스템 설정이 바뀌면 바로 따라간다. */
export function ThemeModeSync() {
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)');
    const apply = () =>
      document.documentElement.classList.toggle(
        'dk',
        useThemeOverride.getState().dark ?? media.matches,
      );
    apply();
    const unsubscribe = useThemeOverride.subscribe(apply);
    media.addEventListener('change', apply);
    return () => {
      unsubscribe();
      media.removeEventListener('change', apply);
    };
  }, []);
  return null;
}
