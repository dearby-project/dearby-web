'use client';

import {
  Button,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@dearby/design-system';
import { shareLink } from '@/shared/lib';

/** 지금 화면의 주소(쿼리 · 해시 없이)를 공유한다 */
export const shareCurrent = (title: string) =>
  void shareLink({ title, url: location.origin + location.pathname });

/** 화면 머리의 공유 버튼(셸 actions 자리). 지금 화면의 주소(쿼리 · 해시 없이)를 공유한다 */
export function ShareButton({ title }: { title: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="plain"
          size="icon-sm"
          icon="share"
          aria-label="공유"
          onClick={() => shareCurrent(title)}
        />
      </TooltipTrigger>
      <TooltipContent>공유</TooltipContent>
    </Tooltip>
  );
}
