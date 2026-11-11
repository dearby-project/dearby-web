import { useSyncExternalStore } from 'react';

/**
 * 넓은 화면(시안의 너비 등급 medium 이상, 폴더블 펼침과 같은 규칙)의 기준. Tailwind의 `md:`(768px)와 같은 값이다:
 * 모양은 CSS(`md:`)로, 동작(시트와 대화상자, 홈의 두 칸과 상세)은 이 쿼리로 나눈다. 숫자는 여기에만 둔다.
 */
export const WIDE_QUERY = '(min-width: 768px)';

/** 미디어 쿼리가 맞는지. 서버가 그릴 때는 false다. */
export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const media = matchMedia(query);
      media.addEventListener('change', onChange);
      return () => media.removeEventListener('change', onChange);
    },
    () => matchMedia(query).matches,
    () => false,
  );
}
