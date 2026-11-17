'use client';

import { useState } from 'react';
import { Icon, ListGroup, ListRow } from '@dearby/design-system';
import { PastActivitySheet } from './PastActivitySheet';

/** "지난 활동 추가" 진입 줄(내 활동 · 내 프로필 활동 기록 맨 위, 계약 05): 누르면 찾기 시트 */
export function AddPastActivity({
  className,
  defaultOpen = false,
}: {
  className?: string;
  /** 열린 채로 시작한다(등록 요청 결과 알림에서 내 등록 요청 목록으로 올 때) */
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <>
      <ListGroup className={className}>
        <ListRow
          add
          icon="addCircle"
          title="지난 활동 추가"
          subtitle="Dearby를 쓰기 전에 참여한 활동을 남겨요"
          trailing={<Icon name="chevronRight" className="size-4" />}
          onClick={() => setOpen(true)}
        />
      </ListGroup>
      <PastActivitySheet open={open} onOpenChange={setOpen} />
    </>
  );
}
