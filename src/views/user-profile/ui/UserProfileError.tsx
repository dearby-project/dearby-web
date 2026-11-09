'use client';

import { LoadError } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

/** 프로필 API가 실패했을 때(연결 실패·5xx). 다시 시도하면 서버 컴포넌트를 다시 불러 그린다 */
export function UserProfileError({ retry }: { retry: () => void }) {
  return (
    <AppShell title="프로필">
      <div className="flex-1 px-6">
        <LoadError message="프로필을 불러오지 못했어요" onRetry={retry} />
      </div>
    </AppShell>
  );
}
