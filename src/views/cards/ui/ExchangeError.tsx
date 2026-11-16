'use client';

import { LoadError } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

/** 명함 받기 화면(/x)을 그리다 오류가 났을 때(빈 화면 대신). 다시 시도하면 화면을 다시 그린다. QR은 1분만 쓸 수 있어 다시 찍으라고 알린다 */
export function ExchangeError({ retry }: { retry: () => void }) {
  return (
    <AppShell title="명함 받기">
      <LoadError
        message="명함 받기 화면을 열지 못했어요. 다시 시도해도 안 되면 상대의 QR을 다시 찍어 주세요"
        onRetry={retry}
      />
    </AppShell>
  );
}
