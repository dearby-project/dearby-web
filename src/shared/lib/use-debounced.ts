import { useEffect, useState } from 'react';

/** value가 ms 동안 바뀌지 않으면 그 값이 된다. 입력 중에는 이전 값이 남아 있다(검색어 보내기 전에 입력이 멈추길 기다릴 때) */
export function useDebounced<T>(value: T, ms: number) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}
