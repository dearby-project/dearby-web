import { THEME_MODE_KEY } from '../config';

// 첫 그림 전에 .dk를 붙여 새로고침할 때 밝은 화면이 비치지 않게 한다. 저장 형식은 zustand persist의 { state: { mode } }다.
const script = `(function(){var m;try{m=JSON.parse(localStorage.getItem(${JSON.stringify(THEME_MODE_KEY)})).state.mode}catch(e){}if(m==="dark"||(m!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dk")})()`;

/** 루트 레이아웃 <head>에 둔다(서버 컴포넌트). */
export function ThemeModeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
