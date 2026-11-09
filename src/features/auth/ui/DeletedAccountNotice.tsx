'use client';

import { Button, Text } from '@dearby/design-system';
import { signOut } from '@/entities/session';

/**
 * 탈퇴한 계정(roles에 DELETED)으로 로그인했을 때 보이는 자리. 복구 흐름은 서버 #22(soft delete)가 정해진 뒤 여기에 붙인다.
 */
export function DeletedAccountNotice({
  onSignedOut,
}: {
  onSignedOut?: () => void;
}) {
  return (
    <div className="flex flex-col gap-4 pt-2">
      <Text variant="body" role="status">
        탈퇴한 계정이에요. 계정 복구는 준비하고 있어요.
      </Text>
      <Button
        variant="mint"
        block
        onClick={() => void signOut().then(onSignedOut)}
      >
        로그아웃
      </Button>
    </div>
  );
}
