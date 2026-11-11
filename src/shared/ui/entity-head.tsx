import type { ReactNode } from 'react';
import { Avatar, cn, Text } from '@dearby/design-system';

/** 배너 바탕: 사진이 있으면 사진, 없으면 브랜드 색 그러데이션(시안 `linear-gradient(140deg, 색, 밝은 색)`), 색도 없으면 앱 기본 청록 */
function bannerStyle(cover?: string, color?: string) {
  if (cover) return { backgroundImage: `url("${cover}")` };
  return {
    backgroundImage: color
      ? `linear-gradient(140deg, ${color}, color-mix(in srgb, ${color} 78%, white))`
      : 'linear-gradient(135deg,#0E5E66,#2FB3B4)',
  };
}

/**
 * 프로그램 · 조직 화면의 머리(시안 ⑤ ⑥ ⑦): 배너, 배너에 걸친 로고와 오른쪽 action 자리(팔로우를 붙일 곳), 이름, 그 아래 줄들(children).
 * 이름은 본문 제목(h2)이다. 화면 제목(h1)은 셸 머리가 맡는다. 배너는 꾸밈이라 화면 읽기에서 뺀다
 */
export function EntityHead({
  cover,
  color,
  logo,
  initial,
  title,
  action,
  children,
  className,
}: {
  cover?: string;
  color?: string;
  logo?: string;
  /** 로고가 없을 때 그리는 첫 글자 */
  initial: string;
  title: string;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <header className={className}>
      <div
        aria-hidden
        className="h-[180px] rounded-xl bg-cover bg-center"
        style={bannerStyle(cover, color)}
      />
      <div className="-mt-10 flex items-end justify-between px-4">
        <Avatar
          size="lg"
          src={logo}
          fallback={initial}
          className="rounded-[18px] border-4 border-background"
        />
        {action}
      </div>
      <Text as="h2" variant="title" className="mt-3 break-words">
        {title}
      </Text>
      {children}
    </header>
  );
}

/** 개수 줄: "1 모집 중 · 0 모집 예정 · 0 지난 활동" 꼴(굵은 숫자와 보조 글) */
export function CountsLine({
  items,
  className,
}: {
  items: { count: number; label: string }[];
  className?: string;
}) {
  return (
    <Text
      as="p"
      variant="caption"
      tone="muted"
      className={cn('mt-3 flex flex-wrap gap-x-3', className)}
    >
      {items.map(({ count, label }) => (
        <span key={label}>
          <Text
            as="b"
            variant="body"
            weight="bold"
            tone="default"
            className="mr-0.5"
          >
            {count}
          </Text>
          {label}
        </span>
      ))}
    </Text>
  );
}
