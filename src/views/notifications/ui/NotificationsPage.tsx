'use client';

import { Icon, Text } from '@dearby/design-system';
import { AppShell } from '@/widgets/app-shell';

/**
 * 알림 목록(시안 ㉗-g, 화면 머리의 알림 버튼, 로그인해야 열린다). 아직 알림 종류가 없어 빈 상태(㉗-g2)만 그린다:
 * 작은 종 원과 한 줄. CTA가 없는 화면이라 시안의 둘째 줄 설명은 두지 않는다(사용자 규칙)
 */
export function NotificationsPage() {
  return (
    <AppShell title="알림">
      <div className="mt-[180px] flex flex-col items-center gap-1.5 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-accent text-accent-foreground [&_svg]:size-[26px]">
          <Icon name="bell" />
        </span>
        <Text variant="subtitle" className="mt-1.5">
          아직 알림이 없어요
        </Text>
      </div>
    </AppShell>
  );
}
