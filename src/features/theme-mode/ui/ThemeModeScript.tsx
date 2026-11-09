import { THEME_MODE_KEY } from '../model/store';

// 첫 그림 전에 고른 화면 모드(없으면 시스템)가 다크면 .dk를 붙여 새로고침할 때 밝은 화면이 비치지 않게 한다.
// 저장소를 읽지 못하면(막은 브라우저) 시스템을 따른다
const script = `try{var m=localStorage.getItem("${THEME_MODE_KEY}")}catch(e){}if(m==="dark"||m!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches)document.documentElement.classList.add("dk")`;

/** 루트 레이아웃 <head>에 둔다(서버 컴포넌트). */
export function ThemeModeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
