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
      className="flex flex-col overflow-hidden rounded-xl bg-card text-card-foreground shadow-control outline-none transition-transform duration-200 ease-out-soft focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.99]"
    >
      <span className="flex h-36 items-center justify-center bg-accent py-5">
        {art}
      </span>
      <span className="flex flex-col gap-1 px-5 py-4">
        <span className="text-xl font-bold">{title}</span>
        <span className="text-[15px]">{description}</span>
        <span className="text-sm text-muted-foreground">{examples}</span>
      </span>
    </Link>
  );
}
