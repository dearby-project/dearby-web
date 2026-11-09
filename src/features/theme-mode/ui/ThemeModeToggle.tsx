'use client';

import { Button } from '@dearby/design-system';
import { useIsDark } from '@/shared/lib';
import { MoonIcon, SunIcon } from '@/shared/ui';
import { useThemeOverride } from '../model/store';

/**
 * 다크 모드 켜고 끄기(디자인 시스템 글래스 아이콘 버튼). 누르면 지금 보이는 것의 반대로 바뀐다.
 * 토글 버튼이라 이름은 "다크 모드"로 두고 상태는 aria-pressed로 알린다(이름까지 바꾸면 화면 낭독기가 상태를 거꾸로 읽는다).
 * 무엇으로 바뀌는지는 툴팁(title)으로 보인다.
 */
export function ThemeModeToggle() {
  const dark = useIsDark();
  return (
    <Button
      variant="glass"
      size="icon-sm"
      aria-label="다크 모드"
      aria-pressed={dark}
      title={dark ? '라이트 모드로 보기' : '다크 모드로 보기'}
      onClick={() => useThemeOverride.setState({ dark: !dark })}
    >
      {dark ? <SunIcon /> : <MoonIcon />}
    </Button>
  );
}
