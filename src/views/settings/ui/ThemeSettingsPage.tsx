'use client';

import { ThemeModePicker } from '@/features/theme-mode';
import { AppShell } from '@/widgets/app-shell';

/** 화면 모드(시안 ㉗-f, 로그인해야 열린다): 시스템·라이트·다크 세 칸. 고르면 바로 바뀌고 기억한다. 화면 모드를 바꾸는 곳은 여기뿐이다 */
export function ThemeSettingsPage() {
  return (
    <AppShell active="profile" title="화면 모드">
      <div className="pt-2">
        <ThemeModePicker />
      </div>
    </AppShell>
  );
}
