'use client';

import { cn, RadioGroup, RadioGroupItem, Text } from '@dearby/design-system';
import {
  setThemeMode,
  THEME_MODE_LABEL,
  useThemeMode,
  type ThemeMode,
} from '../model/store';

const MODES: readonly ThemeMode[] = ['system', 'light', 'dark'];

// 미리 보기 화면(시안 ㉗-f .dmp): 바탕과 세 줄. 지금 화면 모드와 상관없이 그 모드의 색으로 그린다
const PREVIEW: Record<ThemeMode, { screen: string; bar: string }> = {
  system: {
    screen: 'bg-[linear-gradient(90deg,#fff_50%,#0f1112_50%)]',
    bar: 'bg-[linear-gradient(90deg,#e5e5ea_50%,#2a2e31_50%)]',
  },
  light: { screen: 'bg-white', bar: 'bg-[#e5e5ea]' },
  dark: { screen: 'bg-[#0f1112]', bar: 'bg-[#2a2e31]' },
};

/**
 * 화면 모드 세 칸(시안 ㉗-f): 미리 보기 화면 · 이름 · 라디오. 고르면 바로 바뀌고 기억한다.
 * 칸 전체가 라디오의 label이라 어디를 눌러도 고른다
 */
export function ThemeModePicker() {
  const mode = useThemeMode((state) => state.mode);
  return (
    <RadioGroup
      value={mode}
      onValueChange={(value) => setThemeMode(value as ThemeMode)}
      aria-label="화면 모드"
      className="grid max-w-[360px] grid-cols-3 gap-3"
    >
      {MODES.map((item) => (
        <label
          key={item}
          className="flex cursor-pointer flex-col items-center gap-2"
        >
          <span
            aria-hidden
            className={cn(
              'flex aspect-[9/16] w-full flex-col gap-1.5 rounded-[14px] px-2.5 py-3 ring-1 ring-border',
              PREVIEW[item].screen,
              mode === item && 'ring-[2.5px] ring-primary',
            )}
          >
            {[0, 1, 2].map((bar) => (
              <span
                key={bar}
                className={cn('h-2 rounded-full', PREVIEW[item].bar)}
              />
            ))}
          </span>
          <Text variant="body" weight="semibold">
            {THEME_MODE_LABEL[item]}
          </Text>
          <RadioGroupItem value={item} />
        </label>
      ))}
    </RadioGroup>
  );
}
