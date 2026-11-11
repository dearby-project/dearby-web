import { create } from 'zustand';

/**
 * 가는 중인 주소: 화면 안 이동(탭 · 링크)을 시작했고 도착 화면이 아직 그려지지 않았다(#50).
 * 미리 받지 못한 경로라 기다리는 동안 AppShell이 도착 화면의 모양을 그리는 데 쓰고, 도착하면 AppShell이 비운다
 */
export const usePendingNavigation = create<{ href: string | null }>()(() => ({
  href: null,
}));

/** 이동을 시작할 때 부른다. 지금 주소로 가면 주소가 바뀌지 않아 끝나지 않으므로 남기지 않는다 */
export function startNavigation(href: string) {
  if (href !== location.pathname) usePendingNavigation.setState({ href });
}

export function clearNavigation() {
  usePendingNavigation.setState({ href: null });
}
