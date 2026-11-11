'use client';

import { useState } from 'react';
import { Sheet } from '@dearby/design-system';
import { AdaptiveSheetContent, ConfirmDialog } from '@/shared/ui';
import { closeInquiry, useInquiryModal } from '../model/inquiry-modal';
import { InquiryForm } from './InquiryForm';

/**
 * 화면에 하나 있는 문의 시트(좁으면 바텀시트, 넓으면 대화상자). 입력이 있는데 닫으려 하면(바깥 누르기 · Esc) 확인 대화상자로 한 번 묻고,
 * 보내는 동안은 닫지 못한다(닫으면 성공 · 실패 안내를 받을 곳이 없어진다). 닫으면 연 요소로 초점을 돌려준다
 */
export function InquiryModal() {
  const open = useInquiryModal((state) => state.open);
  const [unsaved, setUnsaved] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const close = () => {
    setConfirming(false);
    closeInquiry();
  };
  const change = (next: boolean) => {
    if (next || useInquiryModal.getState().busy) return;
    if (unsaved) setConfirming(true);
    else close();
  };
  const restoreFocus = (event: Event) => {
    const target = useInquiryModal.getState().findReturnFocus();
    if (!target?.isConnected) return;
    event.preventDefault();
    target.focus();
  };

  return (
    <Sheet open={open} onOpenChange={change}>
      <AdaptiveSheetContent title="문의하기" onCloseAutoFocus={restoreFocus}>
        <InquiryForm onUnsavedChange={setUnsaved} onSent={close} />
        <ConfirmDialog
          open={confirming}
          onOpenChange={setConfirming}
          title="문의 닫기"
          message="쓰던 내용이 사라져요"
          action="보내지 않고 닫기"
          variant="destructive-fill"
          onConfirm={close}
        />
      </AdaptiveSheetContent>
    </Sheet>
  );
}
