'use client';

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
import { shareLink } from '@/shared/lib';
import { ConfirmDialog, MORE_ICON } from '@/shared/ui';
import type { HostView } from '../model/host-view';

/**
 * 개설자 보기의 화면 머리 ⋯(시안 ㉙-p2). 화면 액션이 둘 이상이면 ⋯ 하나의 드롭다운에 모은다(README #52):
 * 공유 · 수정(program.edit) · 지우기(개설자, 확인 대화상자로 한 번 묻는다). 시안의 "닫기"는 프로그램 단위 닫기가 서버에 없어 뺐다
 */
export function HostMenu({
  title,
  host,
  onEdit,
}: {
  title: string;
  host: HostView;
  onEdit: () => void;
}) {
  return (
    <>
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Button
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
          <DropdownMenuItem
            onSelect={() =>
              void shareLink({
                title,
                url: location.origin + location.pathname,
              })
            }
          >
            공유
          </DropdownMenuItem>
          {host.canEdit && (
            <DropdownMenuItem onSelect={onEdit}>수정</DropdownMenuItem>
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
      />
    </>
  );
}
