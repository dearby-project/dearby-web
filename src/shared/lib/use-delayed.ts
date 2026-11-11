import { useEffect, useState } from 'react';

/** flag가 ms 동안 이어질 때만 true다. 바로 끝나는 일에 표시가 한 번 번쩍이지 않게 한다 */
export function useDelayed(flag: boolean, ms: number) {
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!flag) return;
    const timer = setTimeout(() => setLate(true), ms);
    return () => {
      clearTimeout(timer);
      setLate(false);
    };
  }, [flag, ms]);
  return flag && late;
}
