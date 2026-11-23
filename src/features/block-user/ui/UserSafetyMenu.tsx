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
import { useBlockUser, useMyBlocks, useUnblockUser } from '@/entities/block';
import { useMyProfile } from '@/entities/profile';
import { useSession } from '@/entities/session';
import { errorMessage } from '@/shared/api';
import { rescueFocusSoon } from '@/shared/lib';
import {
  AdaptiveSheetContent,
  ConfirmDialog,
  MORE_ICON,
  shareCurrent,
  ShareButton,
} from '@/shared/ui';
import { ReportForm } from './ReportForm';

/** 차단하면 생기는 일(확인 창 · 신고 뒤 묻기에 같이 쓴다, dearby-server block.md "차단하면") */
export const BLOCK_EFFECT =
  '서로 명함을 주고받을 수 없고, 참가자 목록에서 서로 보이지 않아요. 상대에게는 알리지 않아요.\n설정 › 차단한 사람에서 언제든 풀 수 있어요';

/**
 * 다른 사람의 ⋯ 메뉴(공개 프로필 · 받은 명함의 화면 머리, 참가자 목록의 줄): "신고하기"와 "차단하기"(이미 차단했으면 "차단 풀기").
 * 차단은 확인 창(빨강 채움)으로 한 번 묻고, 풀기는 묻지 않는다(되돌릴 수 있다). 신고는 시트에서 사유를 받아 보내고,
 * 아직 차단하지 않은 사람이면 이어서 차단도 할지 묻는다(서버 block.md "화면은 신고 뒤에 차단도 할지 묻는다").
 * 로그인하지 않았거나 나 자신이면 그리지 않는다. 메뉴 항목에서 연 창이 닫히면 초점은 ⋯ 버튼으로 돌아간다.
 * shareTitle을 넘기면(공개 프로필 머리) 메뉴 맨 위에 "공유하기"를 두고, 메뉴를 그리지 않을 때는 대신 공유하기 버튼 하나를 둔다
 * (셸 머리의 화면 액션은 버튼 하나까지, 둘 이상이면 ⋯에 모은다)
 */
export function UserSafetyMenu({
  handle,
  name,
  label = '더 보기',
  shareTitle,
}: {
  handle: string;
  /** 확인 창 · 알림에 쓰는 이름(닉네임, 없으면 핸들) */
  name: string;
  /** ⋯ 버튼의 이름. 줄마다 있으면 누구의 메뉴인지 넣는다 */
  label?: string;
  /** 공유할 때의 제목(지금 화면 주소를 공유한다). 없으면 공유를 두지 않는다 */
  shareTitle?: string;
}) {
  const signedIn = useSession((state) => state.status === 'signedIn');
  const me = useMyProfile({ enabled: signedIn });
  const blocks = useMyBlocks({ enabled: signedIn });
  const block = useBlockUser();
  const unblock = useUnblockUser();
  const trigger = useRef<HTMLButtonElement>(null);
  const [confirming, setConfirming] = useState<'menu' | 'report' | null>(null);
  const [reporting, setReporting] = useState(false);
  const [sending, setSending] = useState(false);

  const alone = shareTitle ? <ShareButton title={shareTitle} /> : null;
  if (!signedIn) return alone;
  const same = (other: string) => other.toLowerCase() === handle.toLowerCase();
  if (me.data && same(me.data.handle)) return alone;
  const blocked = blocks.data?.some((item) => same(item.handle)) ?? false;

  const backToTrigger = (event: Event) => {
    if (!trigger.current?.isConnected) return;
    event.preventDefault();
    trigger.current.focus();
  };
  const confirmBlock = () =>
    block.mutate(handle, {
      onSuccess: () => {
        setConfirming(null);
        toast(`${name}님을 차단했어요`);
        // 참가자 목록에서는 그 줄이 빠지며 이 메뉴와 확인 창도 함께 사라져 초점이 갈 곳이 없다
        rescueFocusSoon();
      },
    });
  const lift = () =>
    unblock.mutate(handle, {
      onSuccess: () => toast(`${name}님의 차단을 풀었어요`),
      onError: (error) =>
        toast.error(errorMessage(error, '풀지 못했어요. 다시 시도해 주세요')),
    });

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
                aria-label={label}
              >
                <Svg src={MORE_ICON} />
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent>더 보기</TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="end">
          {shareTitle && (
            <DropdownMenuItem onSelect={() => shareCurrent(shareTitle)}>
              공유하기
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => setReporting(true)}>
            신고하기
          </DropdownMenuItem>
          {blocked ? (
            <DropdownMenuItem disabled={unblock.isPending} onSelect={lift}>
              차단 풀기
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              className="text-destructive"
              disabled={blocks.isPending}
              onSelect={() => {
                block.reset();
                setConfirming('menu');
              }}
            >
              차단하기
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <Sheet
        open={reporting}
        onOpenChange={(open) => {
          if (!open && sending) return;
          setReporting(open);
        }}
      >
        <AdaptiveSheetContent title="신고하기" onCloseAutoFocus={backToTrigger}>
          <ReportForm
            target={{ kind: 'profile', handle }}
            onBusyChange={setSending}
            onSent={() => {
              setReporting(false);
              toast('신고했어요. 운영팀이 살펴볼게요');
              if (!blocked) {
                block.reset();
                setConfirming('report');
              }
            }}
          />
        </AdaptiveSheetContent>
      </Sheet>
      <ConfirmDialog
        open={confirming !== null}
        onOpenChange={(open) => {
          if (!open) setConfirming(null);
        }}
        title={
          confirming === 'report'
            ? `${name}님도 차단할까요`
            : `${name}님을 차단할까요`
        }
        message={
          confirming === 'report'
            ? `신고와 차단은 따로예요. 차단하면 ${BLOCK_EFFECT}`
            : BLOCK_EFFECT
        }
        action="차단하기"
        variant="destructive-fill"
        pending={block.isPending}
        error={
          block.error
            ? errorMessage(block.error, '차단하지 못했어요. 다시 시도해 주세요')
            : undefined
        }
        onCloseAutoFocus={backToTrigger}
        onConfirm={confirmBlock}
      />
    </>
  );
}
