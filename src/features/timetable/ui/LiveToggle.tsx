'use client';

import { useEffect, useState, type CSSProperties, type RefObject } from 'react';
import { cn } from '@dearby/design-system';

/**
 * LIVE 알약(시안 .livep, iOS DearbyLivePill과 같은 두 모양). 켜짐은 청록 면 + 그림자 + 움직이는 막대,
 * 꺼짐은 같은 크기에 면 없이 테두리 + 보조 글자색(DS Badge muted와 같은 조합)이고 막대는 멈춘다. 모양만 그리는 부품이라 단추가 아니다
 */
export function LivePill({
  on,
  className,
}: {
  on: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex h-7 min-w-14 items-center justify-center gap-[5px] rounded-full border px-2 text-micro font-bold tracking-wider transition-colors',
        on
          ? 'border-transparent bg-primary text-primary-foreground shadow-primary'
          : 'border-border bg-transparent text-muted-foreground',
        className,
      )}
    >
      <span aria-hidden className="flex h-3 items-end gap-0.5">
        {[5, 12, 8].map((h, i) => (
          <i
            key={i}
            className={cn(
              'w-[2.5px] origin-bottom rounded-[2px] bg-current',
              on &&
                'animate-[ds-eq_1s_ease-in-out_infinite] motion-reduce:animate-none',
            )}
            style={{
              height: h,
              animationDelay: on ? `${i * 0.2}s` : undefined,
            }}
          />
        ))}
      </span>
      LIVE
    </span>
  );
}

/**
 * Live 카드를 켜고 끄는 단추(계약 02 "Live 카드"): 알약 자체가 단추다. 켜짐이면 aria-pressed.
 * 알약 크기는 그대로 두고 누르는 자리만 44px 이상으로 넓힌다. 줄 · 카드의 링크 안에 넣지 않고 링크 밖에 따로 얹는다
 */
export function LiveToggleButton({
  on,
  onToggle,
  className,
  style,
}: {
  on: boolean;
  onToggle: () => void;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? 'Live 카드 끄기' : 'Live 카드 켜기'}
      onClick={onToggle}
      style={style}
      className={cn(
        'inline-flex min-h-11 min-w-11 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring',
        className,
      )}
    >
      <LivePill on={on} />
    </button>
  );
}

/**
 * 내 활동 줄의 로고 아래 LIVE 토글. 줄은 통째로 하나의 링크라 안에 단추를 넣을 수 없어(링크 안의 단추), 링크 안에는 같은 크기의 빈 자리(slot)만 두고
 * 단추는 줄을 감싼 상자(box) 안에서 그 자리 위에 따로 얹는다(iOS의 알약 자리와 같은 방식). 자리가 움직이면(글이 줄바꿈되는 등) 따라간다
 */
export function LiveSlotToggle({
  on,
  onToggle,
  slot,
  box,
}: {
  on: boolean;
  onToggle: () => void;
  slot: RefObject<HTMLElement | null>;
  box: RefObject<HTMLElement | null>;
}) {
  const [rect, setRect] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);
  useEffect(() => {
    const slotEl = slot.current;
    const boxEl = box.current;
    if (!slotEl || !boxEl) return;
    const measure = () => {
      const s = slotEl.getBoundingClientRect();
      const b = boxEl.getBoundingClientRect();
      const next = {
        left: s.left - b.left,
        top: s.top - b.top,
        width: s.width,
        height: s.height,
      };
      setRect((prev) =>
        prev &&
        prev.left === next.left &&
        prev.top === next.top &&
        prev.width === next.width &&
        prev.height === next.height
          ? prev
          : next,
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(boxEl);
    observer.observe(slotEl);
    return () => observer.disconnect();
  }, [slot, box]);
  if (!rect) return null;
  const width = Math.max(rect.width, 44);
  const height = Math.max(rect.height, 44);
  return (
    <LiveToggleButton
      on={on}
      onToggle={onToggle}
      className="absolute z-10"
      style={{
        left: rect.left - (width - rect.width) / 2,
        top: rect.top - (height - rect.height) / 2,
        width,
        height,
      }}
    />
  );
}
