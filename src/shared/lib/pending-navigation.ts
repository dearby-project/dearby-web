import { create } from 'zustand';

/**
 * 가는 중인 주소: 화면 안 이동(탭 · 링크)을 시작했고 도착 화면이 아직 그려지지 않았다(#50).
 * 미리 받지 못한 경로라 기다리는 동안 AppShell이 도착 화면의 모양을 그리는 데 쓰고, 도착하면 AppShell이 비운다
 */
export const usePendingNavigation = create<{
  href: string | null;
  navigated: boolean;
}>()(() => ({ href: null, navigated: false }));

/** 이동을 시작할 때 부른다. 지금 주소로 가면 주소가 바뀌지 않아 끝나지 않으므로 남기지 않는다 */
export function startNavigation(href: string) {
  usePendingNavigation.setState({
    navigated: true,
    ...(href !== location.pathname && { href }),
  });
}

/**
 * 이 탭에서 화면 안 이동을 한 번이라도 했는지. 참이면 바로 앞 이력이 이 앱의 화면이라 뒤로 가기(router.back)로 돌아갈 수 있고,
 * 거짓이면(주소로 바로 열었다) 앞 이력이 앱 밖일 수 있어 홈으로 보낸다
 */
export const cameFromApp = () => usePendingNavigation.getState().navigated;

export function clearNavigation() {
  usePendingNavigation.setState({ href: null });
}
