import { useSyncExternalStore } from 'react';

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
