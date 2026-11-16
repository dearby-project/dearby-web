/**
 * 누른 줄이 목록에서 빠져(차단 · 풀기) 초점이 body로 떨어졌으면 화면 제목(머리의 h1)으로 옮긴다.
 * 줄이 빠지는 것은 다시 받은 뒤라, 사라짐 · 닫힘 움직임이 끝날 때쯤(0.3초) 본다. 초점이 다른 곳에 있으면 건드리지 않는다
 */
export function rescueFocusSoon() {
  window.setTimeout(() => {
    const active = document.activeElement;
    if (active && active !== document.body) return;
    const title = document.querySelector<HTMLElement>(
      '[data-screen-header] h1',
    );
    if (!title) return;
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }, 300);
}
