'use client';

import { ThemeModePicker } from '@/features/theme-mode';
import { AppShell } from '@/widgets/app-shell';

/** 화면 모드(시안 ㉗-f, 로그인해야 열린다): 시스템·라이트·다크 세 칸. 고르면 바로 바뀌고 화면 머리 토글과 같은 값이다 */
export function ThemeSettingsPage() {
  return (
    <AppShell active="profile" title="화면 모드">
      <div className="pt-2">
        <ThemeModePicker />
      </div>
    </AppShell>
  );
}
