import Link from 'next/link';
import type { ReactNode } from 'react';
import { startNavigation } from '@/shared/lib';

/** 개설 시작의 큰 카드 한 장. 카드 전체가 링크이고, 이름은 제목 · 설명 · 예시를 이어 읽는다 */
export function OpenStartCard({
  href,
  title,
  description,
  examples,
  art,
}: {
  href: string;
  title: string;
  description: string;
  examples: string;
  art: ReactNode;
}) {
  return (
    <Link
      href={href}
      onNavigate={() => startNavigation(href)}
      className="flex flex-col overflow-hidden rounded-lg border border-transparent bg-card text-card-foreground dark:border-white/10 dark:bg-background shadow-control pressable outline-none transition-transform motion-reduce:transition-none duration-200 ease-out-soft focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.99]"
    >
      <span className="flex h-36 items-center justify-center bg-accent py-5">
        {art}
      </span>
      <span className="flex flex-col gap-1 px-5 py-4">
        <span className="text-section font-bold">{title}</span>
        <span className="text-body">{description}</span>
        <span className="text-sm text-muted-foreground">{examples}</span>
      </span>
    </Link>
  );
}
