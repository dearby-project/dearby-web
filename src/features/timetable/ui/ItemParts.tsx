'use client';

import { Button, cn } from '@dearby/design-system';
import type { TimetableItem } from '@/entities/timetable';

/**
 * 담기 단추(골라 담는 항목, 확정된 참가자에게만). 카드를 누르는 버튼 밖 형제로 둔다(버튼 안에 버튼을 두지 않게).
 * 담은 카드 위에서는 바탕이 청록이라 글자색을 따른다
 */
export function PickButton({
  item,
  busy,
  onToggle,
  className,
}: {
  item: TimetableItem;
  busy: boolean;
  onToggle: () => void;
  className?: string;
}) {
  return (
    <Button
      type="button"
      variant="plain"
      size="icon-sm"
      icon={item.picked ? 'check' : 'add'}
      aria-label={
        item.picked ? `${item.title} 내 일정에서 빼기` : `${item.title} 담기`
      }
      aria-pressed={item.picked}
      aria-busy={busy || undefined}
      disabled={busy}
      className={cn(
        item.picked ? 'text-primary-foreground hover:bg-white/15' : '',
        className,
      )}
      onClick={onToggle}
    />
  );
}

/** 항목 카드의 면(테두리 없음): 담은 것은 청록 채움, 공통 항목은 민트 면, 그 밖은 카드 면(라이트는 옅은 그림자, 다크는 한 단계 밝은 면) */
export function itemSurface(item: TimetableItem) {
  if (item.picked) return 'bg-primary text-primary-foreground';
  if (item.trackIds.length === 0) return 'bg-accent text-foreground';
  return 'bg-card shadow-card';
}
