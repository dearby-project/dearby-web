import type { ReactNode } from 'react';

/**
 * 불러오는 영역: 불러오는 동안 aria-busy를 달고, 영역 밖의 화면에 안 보이는 상태 글자로 "불러오는 중"을 알린다(영역마다 하나).
 * 스켈레톤은 화면 읽기에서 숨으므로 이것이 알린다. 상태 글자는 늘 두고 글만 바꿔야 화면 읽기가 바뀐 것을 읽는다
 */
export function LoadingRegion({
  loading,
  className,
  children,
}: {
  loading: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <>
      <p role="status" className="sr-only">
        {loading ? '불러오는 중' : ''}
      </p>
      <div aria-busy={loading || undefined} className={className}>
        {children}
      </div>
    </>
  );
}
