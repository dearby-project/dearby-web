'use client';

import type { ComponentProps, ReactNode } from 'react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Text,
} from '@dearby/design-system';
import { useOpenerFocus } from './opener-focus';

/**
 * 한 번 더 묻는 대화상자(화면 폭과 관계없이 가운데, 2026-11-10 사용자 결정 "다이얼로그로 띄우는게 더 좋을 것 같은데"): 안내와 "취소" · 확인 버튼.
 * 브라우저 confirm 대신 쓴다. 안내의 \n은 줄을 바꾼다. 그만두기는 "취소" · Esc · 바깥 누르기이고 X 닫기는 두지 않는다.
 * 열릴 때 첫 초점은 "취소"다(덜 파괴적인 쪽, 앞에 두어 Radix가 고른다). error는 확인한 일이 실패했을 때의 안내.
 * 확인 버튼 색(variant)은 쓰는 쪽이 정한다(2026-11-09 사용자 결정, #42): 되돌릴 수 없는 동작(프로젝트 지우기·탈퇴)은 destructive-fill(빨강 채움),
 * 입력을 버리는 확인(저장하지 않고 닫기·연결)과 다시 넣을 수 있는 지우기는 destructive(빨강 글자), 되돌릴 수 있는 동작(로그아웃)은 default
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  message,
  action,
  variant,
  onConfirm,
  pending,
  error,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  message: string;
  action: string;
  variant: 'default' | 'destructive' | 'destructive-fill';
  onConfirm: () => void;
  pending?: boolean;
  error?: string;
}) {
  return (
    <SmallDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      message={message}
    >
      {error && (
        <Text variant="caption" tone="destructive" role="alert">
          {error}
        </Text>
      )}
      {/* 두 버튼이 한 줄에 안 들어가면 확인이 위, 취소가 아래로 접힌다 */}
      <div className="mt-3 flex flex-wrap-reverse gap-2">
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="flex-1"
          onClick={() => onOpenChange(false)}
        >
          취소
        </Button>
        <Button
          type="button"
          variant={variant}
          size="lg"
          className="flex-1"
          disabled={pending}
          onClick={onConfirm}
        >
          {action}
        </Button>
      </div>
    </SmallDialog>
  );
}

/**
 * 알리기만 하는 대화상자: 안내와 "확인" 버튼 하나(할 수 없는 일을 눌렀을 때).
 * 연 요소가 아닌 곳으로 초점을 돌려야 하면(다른 대화상자가 닫히며 열릴 때) onCloseAutoFocus를 넘긴다
 */
export function NoticeDialog({
  open,
  onOpenChange,
  title,
  message,
  onCloseAutoFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  message: string;
  onCloseAutoFocus?: CloseAutoFocus;
}) {
  return (
    <SmallDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      message={message}
      onCloseAutoFocus={onCloseAutoFocus}
    >
      <Button
        type="button"
        size="lg"
        block
        className="mt-3"
        onClick={() => onOpenChange(false)}
      >
        확인
      </Button>
    </SmallDialog>
  );
}

type CloseAutoFocus = ComponentProps<typeof DialogContent>['onCloseAutoFocus'];

/**
 * 작은 대화상자 상자: 제목 · 안내 · 버튼을 한 열에 둔다. 디자인 시스템 DialogHeader(닫기 자리를 비움) · DialogFooter(큰 대화상자 아래에 떠 있음)는
 * 큰 대화상자용이라 쓰지 않는다. 하던 일을 멈추고 답을 받는 확인 · 알림이라 역할은 alertdialog다(WAI-ARIA 알림 대화상자 패턴:
 * "Examples include action confirmation prompts and error message confirmations"). Radix AlertDialog도 Dialog 내용에 이 역할만 얹는다.
 * 닫히면 초점을 연 요소로 돌린다(useOpenerFocus)
 */
function SmallDialog({
  open,
  onOpenChange,
  title,
  message,
  onCloseAutoFocus,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  message: string;
  onCloseAutoFocus?: CloseAutoFocus;
  children: ReactNode;
}) {
  const { capture, restoreFocus } = useOpenerFocus();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        role="alertdialog"
        showClose={false}
        onCloseAutoFocus={onCloseAutoFocus ?? restoreFocus}
        className="w-[320px] max-w-[calc(100vw-32px)] gap-2 rounded-[24px] px-6 pb-6 pt-5"
      >
        {capture}
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription className="whitespace-pre-line text-body">
          {message}
        </DialogDescription>
        {children}
      </DialogContent>
    </Dialog>
  );
}
