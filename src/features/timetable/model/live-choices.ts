import { create } from 'zustand';
import type { LiveChoices } from './live-plan';

// 사용자가 누른 LIVE 토글(계약 02 "Live 카드"): 끈 것과 미리 켠 것을 그 브라우저에 그날(서울 날짜)만 기억한다. 다른 기기와 맞추지 않는다.
// 저장소를 막은 브라우저에서도 동작해야 해서 읽고 쓰기를 모두 try/catch로 감싼다(이 탭에서는 그대로 바뀐다)

const PREFIX = 'dearby:live-card:';
const keyOf = (day: string) => `${PREFIX}${day}`;

type State = LiveChoices & { day: string };

const strings = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];

function read(day: string): State {
  try {
    const raw = localStorage.getItem(keyOf(day));
    if (raw) {
      const saved: unknown = JSON.parse(raw);
      if (saved && typeof saved === 'object') {
        const { on, off } = saved as Record<string, unknown>;
        return { day, on: strings(on), off: strings(off) };
      }
    }
  } catch {}
  return { day, on: [], off: [] };
}

function write({ day, on, off }: State) {
  try {
    localStorage.setItem(keyOf(day), JSON.stringify({ on, off }));
    // 지난 날의 기록은 치운다
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key?.startsWith(PREFIX) && key !== keyOf(day))
        localStorage.removeItem(key);
    }
  } catch {}
}

/** 어느 날의 선택을 들고 있는지(day)와 그 선택. 서버가 그릴 때는 비어 있고, 브라우저에서 loadLiveChoices가 채운다 */
export const useLiveChoices = create<State>()(() => ({
  day: '',
  on: [],
  off: [],
}));

/** 그날의 기록을 읽어 둔다(이미 읽었으면 그대로) */
export function loadLiveChoices(day: string) {
  if (useLiveChoices.getState().day !== day) useLiveChoices.setState(read(day));
}

/** 다른 탭에서 바꾼 것을 따라간다. 해제 함수를 돌려준다 */
export function watchLiveChoices(day: string) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === keyOf(day)) useLiveChoices.setState(read(day));
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}

/** 활동의 LIVE를 켜거나 끈다. 켜면 30분 전 규칙과 상관없이 바로 카드가 되고, 끄면 그날 자동으로 다시 켜지지 않는다 */
export function setLive(day: string, activityId: string, on: boolean) {
  loadLiveChoices(day);
  const current = useLiveChoices.getState();
  const without = (list: string[]) => list.filter((id) => id !== activityId);
  const next: State = on
    ? {
        day,
        on: [...without(current.on), activityId],
        off: without(current.off),
      }
    : {
        day,
        on: without(current.on),
        off: [...without(current.off), activityId],
      };
  useLiveChoices.setState(next);
  write(next);
}
