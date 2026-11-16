'use client';

import { Button, Text } from '@dearby/design-system';
import { openCreateProfile } from '@/features/create-profile';

/** 프로필이 없을 때(QR · 연락처 같다): 명함을 주고받으려면 프로필이 있어야 한다 */
export function ProfileNeeded() {
  return (
    <div className="flex flex-col items-start gap-3 py-6">
      <Text variant="body">프로필을 만들면 명함을 주고받을 수 있어요</Text>
      <Button variant="mint" size="sm" onClick={openCreateProfile}>
        프로필 만들기
      </Button>
    </div>
  );
}
