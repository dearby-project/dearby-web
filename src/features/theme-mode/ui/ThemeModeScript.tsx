// 첫 그림 전에 시스템이 다크면 .dk를 붙여 새로고침할 때 밝은 화면이 비치지 않게 한다. 처음에는 언제나 시스템을 따른다
const script =
  'if(matchMedia("(prefers-color-scheme: dark)").matches)document.documentElement.classList.add("dk")';

/** 루트 레이아웃 <head>에 둔다(서버 컴포넌트). */
export function ThemeModeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
