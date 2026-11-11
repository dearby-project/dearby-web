import { useEffect, useState } from 'react';

/** 지금 시각(ms). 남은 시간을 세는 화면이 intervalMs마다 다시 그리게 한다 */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}
