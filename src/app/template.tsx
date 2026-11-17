import type { ReactNode } from 'react';
import { ViewTransition } from 'react';

/**
 * 화면 이동의 전환(2026-11-17 사용자 결정: 전환은 플랫폼 기본 것, 웹은 View Transitions).
 * template은 이동할 때마다 새로 그려져서 이전 화면은 exit, 새 화면은 enter가 켜지고, 브라우저 기본 교차 페이드가 돈다.
 * 직접 만든 애니메이션은 없다. 같은 화면 안의 갱신(default)에는 끼지 않고, 동작 줄이기면 디자인 시스템 styles.css가 끈다.
 * 머리와 탭 막대는 이름을 붙여(AppShell) 화면이 바뀌어도 같은 자리에 있는 것으로 다룬다
 */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="auto" exit="auto" default="none">
      {children}
    </ViewTransition>
  );
}
