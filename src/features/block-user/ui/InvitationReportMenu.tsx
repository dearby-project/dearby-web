'use client';

import { useRef, useState } from 'react';
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Sheet,
  Svg,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  toast,
} from '@dearby/design-system';
import { useBlockUser, useMyBlocks } from '@/entities/block';
import { errorMessage } from '@/shared/api';
import { AdaptiveSheetContent, ConfirmDialog, MORE_ICON } from '@/shared/ui';
import { ReportForm } from './ReportForm';
import { BLOCK_EFFECT } from './UserSafetyMenu';

/**
 * 받은 팀 초대 · 합류 요청 줄의 ⋯(계약 02 "초대 메시지는 신고할 수 있습니다", 서버 #282): "메시지 신고하기".
 * 메시지가 있는 초대에만 그린다(서버도 메시지가 없으면 400, 보낸 사람은 프로필에서 신고한다).
 * 프로필 신고와 같은 시트(사유 · 자세한 내용)로 보내고, 보낸 사람을 아직 차단하지 않았으면 이어서 차단도 할지 묻는다.
 * 신고해도 초대는 그대로라 답하기는 따로 한다
 */
export function InvitationReportMenu({
  invitationId,
  handle,
  name,
}: {
  invitationId: string;
  /** 보낸 사람의 핸들(차단에 쓴다). 없으면 차단은 묻지 않는다 */
  handle: string | null;
  /** 보낸 사람의 이름 */
  name: string;
}) {
  const blocks = useMyBlocks();
  const block = useBlockUser();
  const trigger = useRef<HTMLButtonElement>(null);
  const [reporting, setReporting] = useState(false);
  const [sending, setSending] = useState(false);
  const [asking, setAsking] = useState(false);
  const blocked =
    handle !== null &&
    (blocks.data?.some(
      (item) => item.handle.toLowerCase() === handle.toLowerCase(),
    ) ??
      false);

  const backToTrigger = (event: Event) => {
    if (!trigger.current?.isConnected) return;
    event.preventDefault();
    trigger.current.focus();
  };

  return (
    <>
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Button
                ref={trigger}
                type="button"
                variant="plain"
                size="icon-sm"
                aria-label={`${name}님의 메시지 더 보기`}
              >
                <Svg src={MORE_ICON} />
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent>더 보기</TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setReporting(true)}>
            메시지 신고하기
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Sheet
        open={reporting}
        onOpenChange={(open) => {
          if (!open && sending) return;
          setReporting(open);
        }}
      >
        <AdaptiveSheetContent
          title="메시지 신고하기"
          onCloseAutoFocus={backToTrigger}
        >
          <ReportForm
            target={{ kind: 'invitation', invitationId, sender: name }}
            onBusyChange={setSending}
            onSent={() => {
              setReporting(false);
              toast('신고했어요. 운영팀이 살펴볼게요');
              if (handle && !blocked) {
                block.reset();
                setAsking(true);
              }
            }}
          />
        </AdaptiveSheetContent>
      </Sheet>
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title={`${name}님도 차단할까요`}
        message={`신고와 차단은 따로예요. 차단하면 ${BLOCK_EFFECT}`}
        action="차단하기"
        variant="destructive-fill"
        pending={block.isPending}
        error={
          block.error
            ? errorMessage(block.error, '차단하지 못했어요. 다시 시도해 주세요')
            : undefined
        }
        onCloseAutoFocus={backToTrigger}
        onConfirm={() =>
          handle &&
          block.mutate(handle, {
            onSuccess: () => {
              setAsking(false);
              toast(`${name}님을 차단했어요`);
            },
          })
        }
      />
    </>
  );
}
