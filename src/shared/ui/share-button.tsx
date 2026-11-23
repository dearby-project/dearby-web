'use client';

import {
  Button,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@dearby/design-system';
import { shareLink } from '@/shared/lib';

/**
 * 지금 화면의 주소(쿼리 · 해시 없이)를 공유한다. 홈의 두 칸 상세처럼 그 자리에서 연 상세도 주소창이 상세 주소라 그 주소다.
 * 웹 주소는 지금 연 출처(운영은 https://dearby.wid.io.kr)이고, 앱 링크라 앱이 깔린 기기에서는 앱의 같은 상세가 열린다
 */
export const shareCurrent = (title: string) =>
  void shareLink({ title, url: location.origin + location.pathname });

/** 화면 머리의 "공유하기" 버튼(셸 actions 자리). 지금 화면의 주소(쿼리 · 해시 없이)를 공유한다 */
export function ShareButton({ title }: { title: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="plain"
          size="icon-sm"
          icon="share"
          aria-label="공유하기"
          onClick={() => shareCurrent(title)}
        />
      </TooltipTrigger>
      <TooltipContent>공유하기</TooltipContent>
    </Tooltip>
  );
}
