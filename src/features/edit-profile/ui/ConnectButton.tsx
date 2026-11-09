'use client';

import { useState } from 'react';
import { Button } from '@dearby/design-system';
import { ConfirmSheet } from '@/shared/ui';

/**
 * 외부 계정 연결 버튼. 그 서비스 화면으로 떠나면 저장하지 않은 입력이 사라지므로,
 * 그런 입력(unsaved)이 있을 때만 앱 시트로 한 번 묻는다(#19). 브라우저 confirm은 쓰지 않는다.
 */
export function ConnectButton({
  name,
  unsaved,
  onConnect,
}: {
  name: string;
  unsaved: boolean;
  onConnect: () => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant="mint"
        size="sm"
        aria-label={`${name} 연결`}
        onClick={() => (unsaved ? setConfirming(true) : void onConnect())}
      >
        연결
      </Button>
      <ConfirmSheet
        open={confirming}
        onOpenChange={setConfirming}
        title={`${name} 연결`}
        message="저장하지 않은 내용이 사라져요"
        action="저장하지 않고 연결"
        variant="destructive"
        onConfirm={() => void onConnect()}
      />
    </>
  );
}
