import type { ReactNode } from 'react';
import { Svg, Text } from '@dearby/design-system';

/**
 * 목록 묶음(시안 .h2 · .sub2): 묶음 제목 22/700과 그 아래 보조 줄(정렬 기준). 홈과 발견이 함께 쓴다.
 * 시안의 제목 꺾쇠는 갈 곳(전체 화면)이 생길 때 둔다
 */
export function Section({
  id,
  title,
  sub,
  children,
}: {
  id: string;
  title: string;
  sub?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="mt-4 first:mt-0">
      <Text
        id={id}
        variant="section"
        className="mb-2.5 flex items-center gap-1 [&_svg]:size-[17px] [&_svg]:text-muted-foreground"
      >
        {title}
      </Text>
      {sub && (
        <Text as="p" variant="caption" tone="muted" className="-mt-1.5 mb-1">
          {sub}
        </Text>
      )}
      {children}
    </section>
  );
}

/**
 * 빈 묶음(#192 · #194 사용자 결정): 작은 보조색 아이콘(위)과 그 아래 한 줄 또는 버튼, 가운데 정렬. 설명 줄은 없다.
 * 아이콘 뜻은 앱과 같다: 내 활동 = 카드 묶음, 지원할 수 있는 활동 = 받은 편지함, 모집 예정인 활동 = 달력과 시계
 */
export function EmptyState({
  icon,
  children,
}: {
  icon: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 py-4 text-center">
      <span className="text-muted-foreground [&_svg]:size-7">
        <Svg src={icon} />
      </span>
      {children}
    </div>
  );
}

/** 빈 묶음의 한 줄 */
export const emptyText = (text: string) => (
  <Text as="p" variant="body" tone="muted">
    {text}
  </Text>
);
