// 스크롤이 멈추고 이만큼 지나면 스크롤바가 사라지기 시작한다(시안 스크립트의 700ms 그대로). 사라지는 0.3초는 globals.css
const IDLE = 700;

/**
 * 스크롤하는 동안만 스크롤바를 보이게 한다(#91, 모양은 globals.css): 스크롤 중인 요소에 data-scrollbar="on"을,
 * 멈추면 "off"를 단다. 문서 스크롤은 <html>과 <body>에 함께 단다(문서 스크롤바의 모양을 Chrome · Safari는 body에서, Firefox는 html에서 읽는다).
 * 스크롤 이벤트는 위로 올라오지 않아 문서에서 capture로 한 번에 듣고, 속성만 바꿔 리렌더가 없다.
 * 키보드 · 스크롤바 끌기 · 코드로 옮긴 스크롤도 같은 이벤트라 함께 보인다. 돌려주는 함수는 듣기를 끝낸다
 */
export function watchScrollbars() {
  const timers = new WeakMap<EventTarget, ReturnType<typeof setTimeout>>();
  const mark = (target: EventTarget, state: 'on' | 'off') => {
    const elements =
      target === document
        ? [document.documentElement, document.body]
        : [target];
    for (const element of elements)
      if (element instanceof Element)
        element.setAttribute('data-scrollbar', state);
  };
  const onScroll = ({ target }: Event) => {
    if (!target) return;
    // 이미 보이는 중이면(멈춤을 기다리는 타이머가 있으면) 속성을 다시 쓰지 않는다
    const waiting = timers.get(target);
    if (waiting === undefined) mark(target, 'on');
    clearTimeout(waiting);
    timers.set(
      target,
      setTimeout(() => {
        timers.delete(target);
        mark(target, 'off');
      }, IDLE),
    );
  };
  const options = { capture: true, passive: true };
  document.addEventListener('scroll', onScroll, options);
  return () => document.removeEventListener('scroll', onScroll, options);
}
