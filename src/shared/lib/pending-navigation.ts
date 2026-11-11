import { create } from 'zustand';

/**
 * 가는 중인 주소: 화면 안 이동(탭 · 링크)을 시작했고 도착 화면이 아직 그려지지 않았다(#50).
 * 미리 받지 못한 경로라 기다리는 동안 AppShell이 도착 화면의 모양을 그리는 데 쓰고, 도착하면 AppShell이 비운다
 */
export const usePendingNavigation = create<{
  href: string | null;
  entered: string[];
}>()(() => ({ href: null, entered: [] }));

/** 이동을 시작할 때 부른다. 지금 주소로 가면 주소가 바뀌지 않아 끝나지 않으므로 남기지 않는다 */
export function startNavigation(href: string) {
  usePendingNavigation.setState((state) => ({
    entered: state.entered.includes(href)
      ? state.entered
      : [...state.entered, href],
    ...(href !== location.pathname && { href }),
  }));
}

/**
 * 지금 화면에 화면 안 이동으로 왔는지(이 탭에서 이 주소로 가는 이동을 한 번이라도 시작했는지). 참이면 바로 앞 이력이 이 앱의 화면이라
 * 뒤로 가기(router.back)로 돌아갈 수 있고, 거짓이면(주소로 바로 열었다. 새로 고치면 기억도 사라진다) 앞 이력이 앱 밖일 수 있어 홈으로 보낸다
 */
export const cameFromApp = () =>
  usePendingNavigation.getState().entered.includes(location.pathname);

export function clearNavigation() {
  usePendingNavigation.setState({ href: null });
}
