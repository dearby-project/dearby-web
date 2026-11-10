import { useEffect, useState } from 'react';

/**
 * 지금 시각(밀리초). 분이 바뀔 때마다 새로 읽는다(D-day와 "몇 시간 후" 글이 분 단위라서).
 * 첫 값은 화면이 처음 그려질 때 한 번 읽는다. 서버가 그린 글과 달라질 수 있어 데이터를 받은 뒤에 그리는 곳에서만 쓴다
 */
export function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setTimeout(
      () => setNow(Date.now()),
      60_000 - (Date.now() % 60_000) + 50,
    );
    return () => clearTimeout(timer);
  }, [now]);
  return now;
}
