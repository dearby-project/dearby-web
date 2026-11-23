'use client';

import { useRef } from 'react';
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Svg,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@dearby/design-system';
import { ConfirmDialog, MORE_ICON, shareCurrent } from '@/shared/ui';
import type { HostView } from '../model/host-view';

/**
 * 개설자 보기의 화면 머리 ⋯(시안 ㉙-p2). 화면 액션이 둘 이상이면 ⋯ 하나의 드롭다운에 모은다(README #52):
 * 공유 · 수정(program.edit) · 조직에 등록(사용자가 연 프로그램의 program.edit, 서버 #264) · 지우기(개설자, 확인 대화상자로 한 번 묻는다). 시안의 "닫기"는 프로그램 단위 닫기가 서버에 없어 뺐다
 */
export function HostMenu({
  title,
  host,
  onEdit,
  onRegister,
}: {
  title: string;
  host: HostView;
  onEdit: () => void;
  /** 있으면 "조직에 등록"(사용자가 연 프로그램만) */
  onRegister?: () => void;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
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
                aria-label="더 보기"
              >
                <Svg src={MORE_ICON} />
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent>더 보기</TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => shareCurrent(title)}>
            공유하기
          </DropdownMenuItem>
          {host.canEdit && (
            <DropdownMenuItem onSelect={onEdit}>수정</DropdownMenuItem>
          )}
          {host.canEdit && onRegister && (
            <DropdownMenuItem onSelect={onRegister}>
              조직에 등록
            </DropdownMenuItem>
          )}
          {host.canDelete && (
            <DropdownMenuItem
              className="text-destructive"
              onSelect={host.openDelete}
            >
              지우기
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={host.deleting}
        onOpenChange={host.setDeleting}
        title="프로그램 지우기"
        message="지운 프로그램은 되돌릴 수 없어요"
        action="지우기"
        variant="destructive-fill"
        pending={host.removing}
        error={host.removeError}
        onConfirm={host.confirmDelete}
        // 메뉴 항목에서 열어 연 요소가 없다. ⋯ 버튼으로 돌린다
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          trigger.current?.focus();
        }}
      />
    </>
  );
}
